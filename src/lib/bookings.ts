import "server-only";

import { randomBytes } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { calculateBookingAmounts, rentalDayCount, transitionBooking } from "@/lib/booking-machine";
import { prisma } from "@/lib/prisma";

const requestSchema = z.object({
  itemId: z.string().min(1),
  renterId: z.string().min(1),
  startDate: z.string().date(),
  endDate: z.string().date(),
  deliveryMethod: z.enum(["PICKUP", "DELIVERY"]),
});

const defaultsSchema = z.object({ commissionRate: z.number().int().min(0).max(100), minimumRentalDays: z.number().int().min(1).max(90) });

export class BookingError extends Error {
  constructor(message: string) { super(message); this.name = "BookingError"; }
}

export function todayInJakarta(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((value) => value.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function isDateExclusionError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) return error.code === "P2004";
  return error instanceof Error && error.message.includes("Booking_item_active_dates_excl");
}

export async function createBookingRequest(input: unknown) {
  await expireDueBookings();
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) throw new BookingError("Tanggal dan metode serah terima belum valid.");
  const data = parsed.data;
  if (data.startDate < todayInJakarta() || data.endDate < data.startDate) throw new BookingError("Tanggal sewa harus hari ini atau sesudahnya dan tanggal akhir tidak boleh mendahului tanggal mulai.");
  const startDate = new Date(`${data.startDate}T00:00:00.000Z`);
  const endDate = new Date(`${data.endDate}T00:00:00.000Z`);
  const dayCount = rentalDayCount(startDate, endDate);

  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Item" WHERE "id" = ${data.itemId} FOR UPDATE`;
      const item = await tx.item.findFirst({ where: { id: data.itemId, status: "PUBLISHED" }, select: { id: true, ownerId: true, pricePerDay: true, deposit: true } });
      if (!item) throw new BookingError("Pakaian tidak tersedia untuk dipesan.");
      if (item.ownerId === data.renterId) throw new BookingError("Kamu tidak dapat menyewa pakaian milik akunmu sendiri.");
      const blocked = await tx.availability.findFirst({ where: { itemId: item.id, startDate: { lte: new Date(`${data.endDate}T23:59:59.999Z`) }, endDate: { gte: startDate } }, select: { id: true } });
      if (blocked) throw new BookingError("Pakaian diblokir oleh pemilik pada rentang tanggal tersebut.");
      const setting = await tx.appSetting.findUnique({ where: { key: "marketplace-defaults" }, select: { value: true } });
      const defaults = defaultsSchema.safeParse(setting?.value);
      if (!defaults.success) throw new BookingError("Pengaturan komisi belum tersedia. Hubungi admin.");
      if (dayCount < defaults.data.minimumRentalDays) throw new BookingError(`Masa sewa minimum adalah ${defaults.data.minimumRentalDays} hari.`);
      const amounts = calculateBookingAmounts({ pricePerDay: item.pricePerDay, deposit: item.deposit, shippingFee: 0, commissionRate: defaults.data.commissionRate, dayCount });
      const businessRow = await tx.appSetting.findUnique({ where: { key: "business-settings" }, select: { value: true } });
      const business = z.object({ ownerDecisionHours: z.number().int().min(1).max(168) }).safeParse(businessRow?.value);
      const decisionHours = business.success ? business.data.ownerDecisionHours : 24;
      const code = `LW-${data.startDate.replaceAll("-", "")}-${randomBytes(3).toString("hex").toUpperCase()}`;
      const booking = await tx.booking.create({
        data: {
          code,
          itemId: item.id,
          renterId: data.renterId,
          startDate,
          endDate,
          deliveryMethod: data.deliveryMethod,
          pricePerDaySnapshot: item.pricePerDay,
          ...amounts,
          expiresAt: new Date(Date.now() + decisionHours * 60 * 60 * 1000),
        },
        select: { id: true, code: true, total: true, expiresAt: true },
      });
      await tx.auditLog.create({ data: { actorId: data.renterId, action: "BOOKING_REQUESTED", entity: "Booking", entityId: booking.id, diff: { itemId: item.id, startDate, endDate, total: booking.total } } });
      return booking;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
  } catch (error) {
    if (error instanceof BookingError) throw error;
    if (isDateExclusionError(error)) throw new BookingError("Tanggal tersebut baru saja dipesan orang lain. Pilih rentang tanggal berbeda.");
    throw error;
  }
}

export async function expireDueBookings(now = new Date()): Promise<number> {
  let expired = 0;
  while (true) {
    const candidates = await prisma.booking.findMany({ where: { status: { in: ["REQUESTED", "APPROVED"] }, expiresAt: { lt: now } }, orderBy: { expiresAt: "asc" }, select: { id: true, status: true }, take: 200 });
    for (const booking of candidates) {
      const next = transitionBooking(booking.status, "EXPIRE");
      const result = await prisma.$transaction(async (tx) => {
        const changed = await tx.booking.updateMany({ where: { id: booking.id, status: booking.status, expiresAt: { lt: now } }, data: { status: next } });
        if (changed.count) await tx.auditLog.create({ data: { actorId: "system", action: "BOOKING_EXPIRED", entity: "Booking", entityId: booking.id } });
        return changed.count;
      });
      expired += result;
    }
    if (candidates.length < 200) break;
  }
  const overdueBefore = new Date(`${todayInJakarta(now)}T00:00:00.000Z`);
  const overdueCandidates = await prisma.booking.findMany({ where: { status: "HANDED_OVER", endDate: { lt: overdueBefore } }, select: { id: true }, take: 500 });
  for (const booking of overdueCandidates) {
    const changed = await prisma.booking.updateMany({ where: { id: booking.id, status: "HANDED_OVER", endDate: { lt: overdueBefore } }, data: { status: transitionBooking("HANDED_OVER", "MARK_OVERDUE") } });
    if (changed.count) {
      await prisma.auditLog.create({ data: { actorId: "system", action: "BOOKING_MARKED_OVERDUE", entity: "Booking", entityId: booking.id } });
      expired += changed.count;
    }
  }
  return expired;
}
