"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole, getActiveSession } from "@/lib/authorization";
import { BookingError, createBookingRequest, expireDueBookings } from "@/lib/bookings";
import { calculateBookingAmounts, transitionBooking } from "@/lib/booking-machine";
import { prisma } from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/email";
import { getBusinessSettings } from "@/lib/business-settings";

function bookingRedirect(itemSlug: string, message: string): never {
  const params = new URLSearchParams({ bookingError: message });
  redirect(`/item/${itemSlug}?${params.toString()}`);
}

export async function createBookingAction(itemId: string, itemSlug: string, formData: FormData): Promise<void> {
  const session = await getActiveSession();
  if (!session) redirect(`/login?callbackURL=${encodeURIComponent(`/item/${itemSlug}`)}`);
  if (!session.user.roles.includes("RENTER")) redirect("/unauthorized");
  if (!session.user.emailVerified) redirect("/verify-email");
  const parsed = z.object({ startDate: z.string().date(), endDate: z.string().date(), deliveryMethod: z.enum(["PICKUP", "DELIVERY"]) }).safeParse({ startDate: formData.get("startDate"), endDate: formData.get("endDate"), deliveryMethod: formData.get("deliveryMethod") });
  if (!parsed.success) bookingRedirect(itemSlug, "Tanggal dan metode serah terima harus dipilih.");
  try {
    const booking = await createBookingRequest({ ...parsed.data, itemId, renterId: session.user.id });
    const details = await prisma.booking.findUnique({ where: { id: booking.id }, include: { item: { select: { title: true, owner: { select: { email: true } } } }, renter: { select: { name: true } } } });
    if (details) await sendTransactionalEmail({ to: details.item.owner.email, subject: "Permintaan sewa Loopwear baru", heading: "Ada permintaan sewa baru", body: `${details.renter.name} mengajukan sewa ${details.item.title} (${booking.code}).`, idempotencyKey: `booking-requested:${booking.code}:owner` }).catch((error: unknown) => console.error("Booking request email failed", error));
    revalidatePath("/orders");
    revalidatePath("/owner/bookings");
    redirect(`/orders/${booking.code}`);
  } catch (error) {
    if (error instanceof BookingError) bookingRedirect(itemSlug, error.message);
    throw error;
  }
}

export async function ownerDecideBookingAction(bookingId: string, decision: "approve" | "reject", formData: FormData): Promise<void> {
  const session = await requireRole("OWNER");
  if (!session.user.emailVerified) redirect("/verify-email");
  await expireDueBookings();
  const schema = z.object({ shippingFee: z.preprocess((value) => value === "" || value === null || value === undefined ? 0 : value, z.coerce.number().int().min(0).max(5_000_000)), reason: z.string().trim().max(500).optional() });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success || (decision === "reject" && parsed.success && parsed.data.reason && parsed.data.reason.length < 4)) redirect("/owner/bookings?error=Data%20ongkir%20atau%20alasan%20tidak%20valid");
  const booking = await prisma.booking.findFirst({ where: { id: bookingId, item: { ownerId: session.user.id } }, include: { item: { select: { title: true } }, renter: { select: { email: true } } } });
  if (!booking) redirect("/owner/bookings?error=Pesanan%20tidak%20ditemukan");
  const event = decision === "approve" ? "OWNER_APPROVE" : "OWNER_REJECT";
  let next;
  try { next = transitionBooking(booking.status, event); } catch { redirect("/owner/bookings?error=Pesanan%20sudah%20berubah%20atau%20kedaluwarsa"); }
  const businessSettings = await getBusinessSettings();
  const shippingFee = decision === "approve" && booking.deliveryMethod === "DELIVERY" ? parsed.data.shippingFee : 0;
  const amounts = calculateBookingAmounts({ pricePerDay: booking.pricePerDaySnapshot, deposit: booking.deposit, shippingFee, commissionRate: booking.commissionRate, dayCount: Math.floor((booking.endDate.getTime() - booking.startDate.getTime()) / 86_400_000) + 1 });
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.booking.updateMany({ where: { id: booking.id, status: booking.status, expiresAt: { gt: new Date() } }, data: { status: next, shippingFee: decision === "approve" ? amounts.shippingFee : 0, total: decision === "approve" ? amounts.total : booking.total, commission: amounts.commission, ownerAmount: amounts.ownerAmount, expiresAt: decision === "approve" ? new Date(Date.now() + businessSettings.paymentWindowMinutes * 60_000) : booking.expiresAt, decisionReason: decision === "reject" ? (parsed.data.reason || null) : null } });
    if (updated.count === 0) return false;
    await tx.auditLog.create({ data: { actorId: session.user.id, action: decision === "approve" ? "BOOKING_APPROVED" : "BOOKING_REJECTED", entity: "Booking", entityId: booking.id, diff: { status: next, shippingFee, reason: parsed.data.reason ?? null } } });
    return true;
  });
  if (!result) redirect("/owner/bookings?error=Pesanan%20sudah%20berubah%20atau%20kedaluwarsa");
  await sendTransactionalEmail({ to: booking.renter.email, subject: decision === "approve" ? "Permintaan sewamu disetujui" : "Pembaruan permintaan sewa", heading: decision === "approve" ? "Pesanan disetujui" : "Pesanan ditolak", body: decision === "approve" ? `Pemilik menyetujui ${booking.item.title}. Lanjutkan pembayaran sebelum tenggat pada halaman pesanan.` : `Pemilik belum dapat menerima permintaan ${booking.item.title}. ${parsed.data.reason ?? ""}`, idempotencyKey: `booking-decision:${booking.code}:${decision}` }).catch((error: unknown) => console.error("Booking decision email failed", error));
  revalidatePath("/owner/bookings");
  revalidatePath("/orders");
  revalidatePath(`/orders/${booking.code}`);
  redirect("/owner/bookings?notice=Keputusan%20pesanan%20disimpan");
}

export async function cancelBookingAction(bookingId: string): Promise<void> {
  const session = await requireRole("RENTER");
  await expireDueBookings();
  const booking = await prisma.booking.findFirst({ where: { id: bookingId, renterId: session.user.id }, select: { id: true, code: true, status: true, expiresAt: true } });
  if (!booking) redirect("/orders?error=Pesanan%20tidak%20ditemukan");
  if (booking.status !== "REQUESTED" && booking.status !== "APPROVED") redirect(`/orders/${booking.code}?error=Pesanan%20tidak%20dapat%20dibatalkan%20pada%20status%20ini`);
  let next;
  try { next = transitionBooking(booking.status, "RENTER_CANCEL"); } catch { redirect(`/orders/${booking.code}?error=Pesanan%20tidak%20dapat%20dibatalkan`); }
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.booking.updateMany({ where: { id: booking.id, renterId: session.user.id, status: booking.status, expiresAt: { gt: new Date() } }, data: { status: next } });
    if (!updated.count) return false;
    await tx.auditLog.create({ data: { actorId: session.user.id, action: "BOOKING_CANCELLED_BY_RENTER", entity: "Booking", entityId: booking.id } });
    return true;
  });
  if (!result) redirect(`/orders/${booking.code}?error=Pesanan%20sudah%20berubah%20atau%20kedaluwarsa`);
  revalidatePath("/orders");
  revalidatePath(`/orders/${booking.code}`);
  revalidatePath("/owner/bookings");
  redirect(`/orders/${booking.code}?notice=Pesanan%20dibatalkan`);
}
