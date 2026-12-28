"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { transitionBooking } from "@/lib/booking-machine";
import { prisma } from "@/lib/prisma";

export async function openBookingDisputeAction(bookingId: string, formData: FormData): Promise<void> {
  const session = await requireRole("RENTER");
  const reason = z.string().trim().min(8).max(500).safeParse(formData.get("reason"));
  const booking = await prisma.booking.findFirst({ where: { id: bookingId, renterId: session.user.id } });
  if (!reason.success || !booking || !["PAID", "HANDED_OVER", "RETURNED", "OVERDUE"].includes(booking.status)) redirect("/orders?error=Data%20sengketa%20tidak%20valid");
  const next = transitionBooking(booking.status, "OPEN_DISPUTE");
  const changed = await prisma.booking.updateMany({ where: { id: booking.id, renterId: session.user.id, status: booking.status }, data: { status: next, decisionReason: reason.data } });
  if (!changed.count) redirect(`/orders/${booking.code}?error=Status%20pesanan%20sudah%20berubah`);
  await prisma.auditLog.create({ data: { actorId: session.user.id, action: "BOOKING_DISPUTED", entity: "Booking", entityId: booking.id, diff: { reason: reason.data } } });
  revalidatePath("/admin/bookings");
  redirect(`/orders/${booking.code}?notice=Sengketa%20dikirim%20ke%20admin`);
}

export async function submitReviewAction(bookingId: string, formData: FormData): Promise<void> {
  const session = await requireRole("RENTER");
  const parsed = z.object({ rating: z.coerce.number().int().min(1).max(5), comment: z.string().trim().min(10).max(1000) }).safeParse(Object.fromEntries(formData));
  const booking = await prisma.booking.findFirst({ where: { id: bookingId, renterId: session.user.id }, select: { id: true, code: true, status: true } });
  if (!parsed.success || !booking || booking.status !== "COMPLETED") redirect(`/orders?error=Ulasan%20hanya%20untuk%20pesanan%20selesai`);
  await prisma.review.create({ data: { bookingId: booking.id, authorId: session.user.id, ...parsed.data } }).catch(() => redirect(`/orders/${booking.code}?error=Kamu%20sudah%20memberi%20ulasan`));
  await prisma.auditLog.create({ data: { actorId: session.user.id, action: "BOOKING_REVIEW_CREATED", entity: "Review", entityId: booking.id, diff: { rating: parsed.data.rating } } });
  revalidatePath(`/orders/${booking.code}`);
  redirect(`/orders/${booking.code}?notice=Ulasan%20terkirim`);
}

export async function adminCompleteBookingAction(bookingId: string): Promise<void> {
  const session = await requireRole("ADMIN");
  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { item: { select: { ownerId: true } }, conditionPhotos: { select: { stage: true, uploadedById: true } } } });
    if (!booking || booking.status !== "RETURNED") return false;
    const users = new Set(booking.conditionPhotos.filter((photo) => photo.stage === "RETURN").map((photo) => photo.uploadedById));
    if (!users.has(booking.renterId) || !users.has(booking.item.ownerId)) return false;
    const next = transitionBooking(booking.status, "COMPLETE");
    const changed = await tx.booking.updateMany({ where: { id: booking.id, status: "RETURNED" }, data: { status: next } });
    if (!changed.count) return false;
    await tx.depositRefund.create({ data: { bookingId: booking.id, amount: booking.deposit } });
    await tx.payout.create({ data: { bookingId: booking.id, ownerId: booking.item.ownerId, amount: booking.ownerAmount } });
    await tx.auditLog.create({ data: { actorId: session.user.id, action: "BOOKING_COMPLETED", entity: "Booking", entityId: booking.id, diff: { status: next, depositRefund: booking.deposit, payout: booking.ownerAmount } } });
    return true;
  });
  if (!result) redirect("/admin/bookings?error=Pesanan%20belum%20memenuhi%20syarat%20penyelesaian");
  revalidatePath("/admin/bookings"); revalidatePath("/admin/payouts"); revalidatePath("/orders");
  redirect("/admin/bookings?notice=Pesanan%20selesai%3B%20refund%20deposit%20dan%20payout%20menunggu%20transfer%20manual");
}

export async function adminResolveDisputeAction(bookingId: string, resolution: "completed" | "cancelled"): Promise<void> {
  const session = await requireRole("ADMIN");
  const booking = await prisma.booking.findFirst({ where: { id: bookingId, status: "DISPUTED" }, include: { item: { select: { ownerId: true } } } });
  if (!booking) redirect("/admin/bookings?error=Sengketa%20tidak%20ditemukan");
  const next = transitionBooking("DISPUTED", resolution === "completed" ? "RESOLVE_COMPLETED" : "RESOLVE_CANCELLED");
  await prisma.$transaction(async (tx) => {
    const changed = await tx.booking.updateMany({ where: { id: booking.id, status: "DISPUTED" }, data: { status: next } });
    if (!changed.count) return;
    if (resolution === "completed") {
      await tx.depositRefund.create({ data: { bookingId, amount: booking.deposit } });
      await tx.payout.create({ data: { bookingId, ownerId: booking.item.ownerId, amount: booking.ownerAmount } });
    }
    await tx.auditLog.create({ data: { actorId: session.user.id, action: `DISPUTE_RESOLVED_${resolution.toUpperCase()}`, entity: "Booking", entityId: booking.id, diff: { status: next } } });
  });
  revalidatePath("/admin/bookings"); revalidatePath("/admin/payouts");
  redirect("/admin/bookings?notice=Keputusan%20sengketa%20disimpan");
}

export async function adminSettleDepositRefundAction(refundId: string, formData: FormData): Promise<void> {
  const session = await requireRole("ADMIN");
  const parsed = z.object({ deduction: z.coerce.number().int().min(0).max(50_000_000), reason: z.string().trim().max(500).optional() }).safeParse(Object.fromEntries(formData));
  const refund = await prisma.depositRefund.findFirst({ where: { id: refundId, status: "PENDING" }, include: { booking: { select: { deposit: true } } } });
  if (!parsed.success || !refund || parsed.data.deduction > refund.booking.deposit) redirect("/admin/payouts?error=Potongan%20deposit%20tidak%20valid");
  const updated = await prisma.depositRefund.updateMany({ where: { id: refundId, status: "PENDING" }, data: { amount: refund.amount - parsed.data.deduction, deduction: parsed.data.deduction, reason: parsed.data.reason ?? null, status: "PAID", paidAt: new Date() } });
  if (updated.count) await prisma.auditLog.create({ data: { actorId: session.user.id, action: "DEPOSIT_REFUND_PAID_MANUALLY", entity: "DepositRefund", entityId: refundId, diff: { paidAmount: refund.amount - parsed.data.deduction, deduction: parsed.data.deduction, reason: parsed.data.reason ?? null } } });
  revalidatePath("/admin/payouts"); redirect("/admin/payouts?notice=Refund%20deposit%20dicatat");
}

export async function adminMarkPayoutPaidAction(payoutId: string, formData: FormData): Promise<void> {
  const session = await requireRole("ADMIN");
  const proofUrl = z.string().url().max(2000).safeParse(formData.get("proofUrl"));
  if (!proofUrl.success) redirect("/admin/payouts?error=URL%20bukti%20transfer%20tidak%20valid");
  const updated = await prisma.payout.updateMany({ where: { id: payoutId, status: "PENDING" }, data: { status: "PAID", proofUrl: proofUrl.data, paidAt: new Date() } });
  if (updated.count) await prisma.auditLog.create({ data: { actorId: session.user.id, action: "OWNER_PAYOUT_PAID_MANUALLY", entity: "Payout", entityId: payoutId, diff: { proofUrl: proofUrl.data } } });
  revalidatePath("/admin/payouts"); revalidatePath("/owner/earnings"); redirect("/admin/payouts?notice=Payout%20dicatat");
}
