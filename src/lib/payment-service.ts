import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { getEnvironment } from "@/lib/env";
import { expireDueBookings } from "@/lib/bookings";
import { MidtransError, requestSnapRedirect } from "@/lib/midtrans";
import { prisma } from "@/lib/prisma";

export class PaymentError extends Error {
  constructor(message: string) { super(message); this.name = "PaymentError"; }
}

export async function createOrReuseSnapPayment(input: { bookingCode: string; renterId: string; recipientPhone: string; deliveryAddress: string }) {
  const env = getEnvironment();
  if (!env.MIDTRANS_SERVER_KEY || !env.MIDTRANS_CLIENT_KEY || !env.MIDTRANS_SIGNATURE_KEY) {
    throw new PaymentError("Tambahkan MIDTRANS_SERVER_KEY, MIDTRANS_CLIENT_KEY, dan MIDTRANS_SIGNATURE_KEY ke .env untuk mengaktifkan pembayaran.");
  }
  await expireDueBookings();
  const pending = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findFirst({ where: { code: input.bookingCode, renterId: input.renterId }, include: { item: { select: { title: true } }, renter: { select: { name: true, email: true } } } });
    if (!booking) throw new PaymentError("Pesanan tidak ditemukan.");
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id" = ${booking.id} FOR UPDATE`;
    const locked = await tx.booking.findUniqueOrThrow({ where: { id: booking.id }, include: { item: { select: { title: true } }, renter: { select: { name: true, email: true } } } });
    if (locked.status !== "APPROVED" || locked.expiresAt <= new Date()) throw new PaymentError("Pesanan tidak lagi menunggu pembayaran.");
    const attempts = await tx.payment.findMany({ where: { bookingId: locked.id }, orderBy: { attempt: "desc" }, take: 5 });
    const reusable = attempts.find((payment) => payment.status === "PENDING" && payment.redirectUrl);
    if (reusable?.redirectUrl) return { existingUrl: reusable.redirectUrl };
    const creating = attempts.find((payment) => payment.status === "CREATING");
    if (creating && Date.now() - creating.createdAt.getTime() < 10 * 60_000) throw new PaymentError("Halaman pembayaran sedang dibuat. Tunggu sebentar lalu coba lagi.");
    if (creating) await tx.payment.update({ where: { id: creating.id }, data: { status: "FAILED" } });
    const attempt = (attempts[0]?.attempt ?? 0) + 1;
    if (attempt > 5) throw new PaymentError("Batas percobaan pembayaran tercapai. Hubungi admin.");
    const payment = await tx.payment.create({ data: { bookingId: locked.id, providerOrderId: `${locked.code}-P${attempt}`, attempt, amount: locked.total, status: "CREATING" }, select: { id: true, providerOrderId: true, amount: true } });
    await tx.booking.update({ where: { id: locked.id }, data: { recipientPhone: input.recipientPhone, deliveryAddress: locked.deliveryMethod === "DELIVERY" ? input.deliveryAddress : null } });
    return {
      existingUrl: null,
      payment,
      booking: {
        code: locked.code,
        title: locked.item.title,
        rentFee: locked.rentFee,
        deposit: locked.deposit,
        shippingFee: locked.shippingFee,
        expiresAt: locked.expiresAt,
        customerName: locked.renter.name,
        customerEmail: locked.renter.email,
        customerPhone: input.recipientPhone,
      },
    };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
  if (pending.existingUrl) return pending.existingUrl;
  if (!pending.payment || !pending.booking) throw new PaymentError("Data pembayaran tidak lengkap. Coba lagi.");

  try {
    const snap = await requestSnapRedirect({ providerOrderId: pending.payment.providerOrderId, amount: pending.payment.amount, expiresAt: pending.booking.expiresAt, bookingCode: pending.booking.code, itemTitle: pending.booking.title, rentFee: pending.booking.rentFee, deposit: pending.booking.deposit, shippingFee: pending.booking.shippingFee, customerName: pending.booking.customerName, customerEmail: pending.booking.customerEmail, customerPhone: pending.booking.customerPhone });
    await prisma.payment.update({ where: { id: pending.payment.id, status: "CREATING" }, data: { status: "PENDING", snapToken: snap.token, redirectUrl: snap.redirectUrl } });
    await prisma.auditLog.create({ data: { actorId: input.renterId, action: "PAYMENT_SNAP_CREATED", entity: "Payment", entityId: pending.payment.id, diff: { bookingCode: pending.booking.code, attempt: pending.payment.providerOrderId.slice(-1) } } });
    return snap.redirectUrl;
  } catch (error) {
    await prisma.payment.updateMany({ where: { id: pending.payment.id, status: "CREATING" }, data: { status: "FAILED" } });
    if (error instanceof MidtransError) throw new PaymentError(error.message);
    throw new PaymentError("Koneksi pembayaran gagal. Coba lagi beberapa saat.");
  }
}
