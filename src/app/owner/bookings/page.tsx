import { ownerDecideBookingAction } from "@/app/actions/bookings";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/authorization";
import { expireDueBookings } from "@/lib/bookings";
import { formatDateJakarta, formatDateTimeJakarta, formatRupiah, formatStatus } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function OwnerBookingsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const session = await requireRole("OWNER");
  await expireDueBookings();
  const [bookings, query] = await Promise.all([
    prisma.booking.findMany({ where: { item: { ownerId: session.user.id } }, include: { item: { select: { title: true, slug: true } }, renter: { select: { name: true, phone: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
    searchParams,
  ]);
  return (
    <main className="page-shell owner-dashboard"><SiteHeader /><section className="owner-page-heading"><div><span className="eyebrow">Ruang pemilik</span><h1>Permintaan sewa<span>.</span></h1><p>Tinjau tanggal dan konfirmasi ongkir sebelum penyewa membayar.</p></div></section>
      {query.error && <p className="owner-error">{query.error}</p>}{query.notice && <p className="owner-success">{query.notice}</p>}
      {bookings.length ? <div className="owner-booking-list">{bookings.map((booking) => { const approve = ownerDecideBookingAction.bind(null, booking.id, "approve"); const reject = ownerDecideBookingAction.bind(null, booking.id, "reject"); const paid = !["REQUESTED", "APPROVED", "REJECTED", "EXPIRED", "CANCELLED"].includes(booking.status); return <article className="owner-booking-card" key={booking.id}><div className="owner-booking-card-head"><div><span className="eyebrow">{booking.code} · {booking.renter.name}</span><h2>{booking.item.title}</h2></div><span className={`status-pill status-${booking.status.toLowerCase()}`}>{formatStatus(booking.status)}</span></div><div className="booking-facts"><p><span>Tanggal</span><strong>{formatDateJakarta(booking.startDate)} – {formatDateJakarta(booking.endDate)}</strong></p><p><span>Metode</span><strong>{booking.deliveryMethod === "PICKUP" ? "Ambil sendiri" : "Dikirim"}</strong></p><p><span>Sewa + deposit</span><strong>{formatRupiah(booking.rentFee + booking.deposit)}</strong></p><p><span>Batas tindakan</span><strong>{formatDateTimeJakarta(booking.expiresAt)}</strong></p></div>{paid && <section className="paid-contact"><h3>Kontak untuk pesanan dibayar</h3><p>Penyewa: {booking.renter.name}{booking.renter.phone ? ` · ${booking.renter.phone}` : ""}</p><p>Nomor penerima: {booking.recipientPhone ?? "Belum diisi"}</p>{booking.deliveryAddress && <p>Alamat: {booking.deliveryAddress}</p>}</section>}{booking.status === "REQUESTED" && <div className="owner-booking-actions"><form action={approve} className="booking-approve-form">{booking.deliveryMethod === "DELIVERY" && <label>Ongkir (Rp)<input min="0" name="shippingFee" required step="1000" type="number" /></label>}<Button type="submit">Setujui permintaan</Button></form><form action={reject} className="booking-reject-form"><label>Alasan (opsional)<input maxLength={500} name="reason" placeholder="Jelaskan alasan" /></label><Button type="submit" variant="outline">Tolak</Button></form></div>}{booking.status === "APPROVED" && <p className="owner-muted">Disetujui. Penyewa dapat membayar hingga {formatDateTimeJakarta(booking.expiresAt)}.</p>}{booking.decisionReason && <p className="owner-muted">Alasan penolakan: {booking.decisionReason}</p>}</article>; })}</div> : <div className="empty-results"><span className="eyebrow">Belum ada permintaan</span><h2>Permintaan sewa akan muncul di sini.</h2></div>}
    </main>
  );
}
