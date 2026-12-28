import Link from "next/link";
import { createSnapPaymentAction } from "@/app/actions/payments";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/authorization";
import { expireDueBookings } from "@/lib/bookings";
import { formatDateJakarta, formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ error?: string }> }) {
  const session = await requireRole("RENTER");
  if (!session.user.emailVerified) redirect("/verify-email");
  await expireDueBookings();
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const booking = await prisma.booking.findFirst({ where: { code, renterId: session.user.id }, include: { item: { select: { title: true } } } });
  if (!booking) notFound();
  if (booking.status !== "APPROVED" || booking.expiresAt <= new Date()) redirect(`/orders/${encodeURIComponent(code)}?error=Pesanan%20tidak%20lagi%20menunggu%20pembayaran`);
  const action = createSnapPaymentAction.bind(null, booking.code);
  return <main className="page-shell orders-page"><SiteHeader /><div className="detail-breadcrumb"><Link href={`/orders/${booking.code}`}>Pesanan {booking.code}</Link><span>/</span><span>Pembayaran</span></div><section className="checkout-panel"><span className="eyebrow">Checkout aman</span><h1>Selesaikan sewamu<span>.</span></h1><p>{booking.item.title} · {formatDateJakarta(booking.startDate)} – {formatDateJakarta(booking.endDate)}</p>{query.error && <p aria-live="polite" className="owner-error">{query.error}</p>}<div className="booking-facts"><p><span>Biaya sewa</span><strong>{formatRupiah(booking.rentFee)}</strong></p><p><span>Deposit</span><strong>{formatRupiah(booking.deposit)}</strong></p><p><span>Ongkir</span><strong>{formatRupiah(booking.shippingFee)}</strong></p><p><span>Total</span><strong>{formatRupiah(booking.total)}</strong></p></div><form action={action} className="checkout-form"><label>Nomor telepon penerima<input autoComplete="tel" maxLength={20} name="recipientPhone" required /></label>{booking.deliveryMethod === "DELIVERY" && <label>Alamat pengiriman<textarea autoComplete="street-address" maxLength={500} name="deliveryAddress" required rows={3} /></label>}<label className="checkout-agreement"><input name="agree" required type="checkbox" />Saya menyetujui total dan syarat penyewaan yang berlaku.</label><Button size="lg" type="submit">Lanjut ke pembayaran</Button></form><p className="owner-muted">Status pesanan berubah setelah notifikasi pembayaran tervalidasi dari Midtrans.</p></section></main>;
}
