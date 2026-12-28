import { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sendTransactionalEmail } from "@/lib/email";
import { getEnvironment } from "@/lib/env";
import { transitionBooking } from "@/lib/booking-machine";
import { parseMidtransAmount, verifyMidtransSignature } from "@/lib/midtrans-signature";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const notificationSchema = z.object({
  order_id: z.string().min(1).max(50),
  status_code: z.string().min(1).max(8),
  gross_amount: z.string().min(1).max(32),
  signature_key: z.string().min(1).max(256),
  transaction_status: z.string().min(1).max(32),
  fraud_status: z.string().max(32).optional(),
  transaction_id: z.string().max(100).optional(),
});

export async function POST(request: Request) {
  const env = getEnvironment();
  if (!env.MIDTRANS_SIGNATURE_KEY) return NextResponse.json({ error: "Payment notification is not configured." }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON notification." }, { status: 400 }); }
  const parsed = notificationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment notification." }, { status: 400 });
  const notification = parsed.data;
  if (!verifyMidtransSignature({ orderId: notification.order_id, statusCode: notification.status_code, grossAmount: notification.gross_amount, signature: notification.signature_key, signatureSecret: env.MIDTRANS_SIGNATURE_KEY })) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }
  const amount = parseMidtransAmount(notification.gross_amount);
  if (amount === null) return NextResponse.json({ error: "Invalid gross amount." }, { status: 400 });
  const existing = await prisma.payment.findUnique({ where: { providerOrderId: notification.order_id }, select: { id: true, amount: true } });
  if (!existing) return NextResponse.json({ error: "Unknown payment order." }, { status: 404 });
  if (existing.amount !== amount) return NextResponse.json({ error: "Payment amount mismatch." }, { status: 400 });

  const rawPayload: Prisma.InputJsonObject = {
    status_code: notification.status_code,
    transaction_status: notification.transaction_status,
    gross_amount: notification.gross_amount,
    fraud_status: notification.fraud_status ?? "",
    transaction_id: notification.transaction_id ?? "",
  };
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Payment" WHERE "id" = ${existing.id} FOR UPDATE`;
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: existing.id } });
    const booking = await tx.booking.findUniqueOrThrow({ where: { id: payment.bookingId }, include: { item: { select: { title: true, owner: { select: { email: true } } } }, renter: { select: { email: true } } } });
    if (payment.status === "SETTLED" || payment.status === "LATE_SUCCESS") return { kind: "duplicate" as const };
    const successful = notification.status_code === "200" && (notification.transaction_status === "settlement" || notification.transaction_status === "capture") && notification.fraud_status === "accept";
    if (successful) {
      if (booking.status !== "APPROVED" || booking.expiresAt <= new Date()) {
        await tx.payment.update({ where: { id: payment.id }, data: { status: "LATE_SUCCESS", transactionId: notification.transaction_id ?? null, rawPayload } });
        await tx.auditLog.create({ data: { actorId: "system", action: "PAYMENT_SETTLED_AFTER_BOOKING_CLOSED", entity: "Payment", entityId: payment.id, diff: { bookingCode: booking.code } } });
        return { kind: "late" as const };
      }
      const next = transitionBooking(booking.status, "PAYMENT_CONFIRMED");
      await tx.booking.update({ where: { id: booking.id }, data: { status: next } });
      await tx.payment.update({ where: { id: payment.id }, data: { status: "SETTLED", transactionId: notification.transaction_id ?? null, rawPayload } });
      await tx.auditLog.create({ data: { actorId: "system", action: "PAYMENT_SETTLED", entity: "Payment", entityId: payment.id, diff: { bookingCode: booking.code, amount } } });
      return { kind: "settled" as const, code: booking.code, title: booking.item.title, renterEmail: booking.renter.email, ownerEmail: booking.item.owner.email };
    }
    if (notification.transaction_status === "expire") {
      await tx.payment.update({ where: { id: payment.id }, data: { status: "EXPIRED", transactionId: notification.transaction_id ?? null, rawPayload } });
      if (booking.status === "APPROVED") await tx.booking.update({ where: { id: booking.id }, data: { status: transitionBooking(booking.status, "EXPIRE") } });
      await tx.auditLog.create({ data: { actorId: "system", action: "PAYMENT_EXPIRED", entity: "Payment", entityId: payment.id, diff: { bookingCode: booking.code } } });
      return { kind: "expired" as const };
    }
    if (["deny", "cancel", "failure"].includes(notification.transaction_status)) {
      await tx.payment.update({ where: { id: payment.id }, data: { status: "FAILED", transactionId: notification.transaction_id ?? null, rawPayload } });
      return { kind: "failed" as const };
    }
    await tx.payment.update({ where: { id: payment.id }, data: { status: "PENDING", transactionId: notification.transaction_id ?? null, rawPayload } });
    return { kind: "pending" as const };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  if (result.kind === "settled") {
    const message = `Pembayaran ${result.code} untuk ${result.title} sudah terkonfirmasi.`;
    await Promise.all([
      sendTransactionalEmail({ to: result.renterEmail, subject: "Pembayaran Loopwear terkonfirmasi", heading: "Pembayaran diterima", body: message, idempotencyKey: `payment-settled:${result.code}:renter` }).catch((error: unknown) => console.error("Renter payment email failed", error)),
      sendTransactionalEmail({ to: result.ownerEmail, subject: "Pakaian Loopwear siap diserahkan", heading: "Pesanan sudah dibayar", body: message, idempotencyKey: `payment-settled:${result.code}:owner` }).catch((error: unknown) => console.error("Owner payment email failed", error)),
    ]);
  }
  return NextResponse.json({ received: true, result: result.kind });
}
