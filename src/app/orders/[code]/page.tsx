import Image from "next/image";
import Link from "next/link";
import { cancelBookingAction } from "@/app/actions/bookings";
import { openBookingDisputeAction, submitReviewAction } from "@/app/actions/completion";
import { ConditionUploadForm } from "@/components/condition-upload-form";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/authorization";
import { expireDueBookings } from "@/lib/bookings";
import { formatDateJakarta, formatDateTimeJakarta, formatRupiah, formatStatus } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ error?: string; notice?: string }> }) {
  const session = await requireRole("RENTER");
  await expireDueBookings();
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const booking = await prisma.booking.findFirst({ where: { code, renterId: session.user.id }, include: { item: { include: { category: true, images: { orderBy: { order: "asc" }, take: 1 }, owner: { select: { name: true, phone: true } } } }, conditionPhotos: { select: { stage: true, uploadedById: true } }, reviews: { where: { authorId: session.user.id }, select: { id: true } } } });
  if (!booking) notFound();
  const image = booking.item.images[0]?.url ?? booking.item.category.image ?? "/placeholders/dress.svg";
  return (
    <main className="page-shell orders-page"><SiteHeader /><div className="detail-breadcrumb"><Link href="/orders">Pesanan</Link><span>/</span><span>{booking.code}</span></div>
      {query.error && <p className="owner-error">{query.error}</p>}{query.notice && <p className="owner-success">{query.notice}</p>}
      <section className="order-detail-layout"><div className="order-product-card"><div className="order-product-image"><Image alt={`Ilustrasi pakaian ${booking.item.title}`} fill sizes="(max-width: 700px) 80vw, 34vw" src={image} /></div><span className="eyebrow">{booking.item.category.name}</span><h1>{booking.item.title}</h1><Link className="text-link" href={`/item/${booking.item.slug}`}>Lihat detail pakaian ↗</Link></div><div className="order-summary"><span className="eyebrow">Pesanan {booking.code}</span><h2>Permintaan sewamu<span>.</span></h2><span className={`status-pill status-${booking.status.toLowerCase()}`}>{formatStatus(booking.status)}</span><div className="booking-facts"><p><span>Tanggal sewa</span><strong>{formatDateJakarta(booking.startDate)} – {formatDateJakarta(booking.endDate)}</strong></p><p><span>Serah terima</span><strong>{booking.deliveryMethod === "PICKUP" ? "Ambil sendiri" : "Dikirim"}</strong></p><p><span>Harga per hari (snapshot)</span><strong>{formatRupiah(booking.pricePerDaySnapshot)}</strong></p><p><span>Biaya sewa</span><strong>{formatRupiah(booking.rentFee)}</strong></p><p><span>Deposit</span><strong>{formatRupiah(booking.deposit)}</strong></p><p><span>Ongkir</span><strong>{formatRupiah(booking.shippingFee)}</strong></p><p><span>Total</span><strong>{formatRupiah(booking.total)}</strong></p><p><span>Tenggat pemilik/pembayaran</span><strong>{formatDateTimeJakarta(booking.expiresAt)}</strong></p></div>{booking.decisionReason && <p className="owner-error">{booking.decisionReason}</p>}{booking.status === "APPROVED" && <Link className="button button-primary" href={`/checkout/${booking.code}`}>Lanjutkan pembayaran</Link>}{booking.status === "REQUESTED" && <><p className="owner-muted">Kontak dan alamat akan tersedia setelah pembayaran.</p><form action={cancelBookingAction.bind(null, booking.id)}><Button type="submit" variant="outline">Batalkan permintaan</Button></form></>}{booking.status !== "REQUESTED" && booking.status !== "APPROVED" && booking.status !== "REJECTED" && booking.status !== "EXPIRED" && booking.status !== "CANCELLED" && <section className="paid-contact"><h3>Kontak serah terima</h3><p>Pemilik: {booking.item.owner.name}{booking.item.owner.phone ? ` · ${booking.item.owner.phone}` : ""}</p><p>Nomor penerima: {booking.recipientPhone ?? "Belum diisi"}</p>{booking.deliveryAddress && <p>Alamat: {booking.deliveryAddress}</p>}</section>}{booking.status === "PAID" && !booking.conditionPhotos.some((photo) => photo.stage === "HANDOVER" && photo.uploadedById === session.user.id) && <ConditionUploadForm code={booking.code} stage="HANDOVER" />}{["HANDED_OVER", "OVERDUE"].includes(booking.status) && !booking.conditionPhotos.some((photo) => photo.stage === "RETURN" && photo.uploadedById === session.user.id) && <ConditionUploadForm code={booking.code} stage="RETURN" />}{["PAID", "HANDED_OVER", "OVERDUE", "RETURNED"].includes(booking.status) && <form action={openBookingDisputeAction.bind(null, booking.id)} className="payout-proof-form"><label>Ajukan sengketa<input maxLength={500} minLength={8} name="reason" placeholder="Jelaskan masalah" required /></label><Button variant="outline" type="submit">Kirim ke admin</Button></form>}{booking.status === "COMPLETED" && !booking.reviews.length && <form action={submitReviewAction.bind(null, booking.id)} className="payout-proof-form"><label>Rating<select defaultValue="5" name="rating">{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} bintang</option>)}</select></label><label>Ulasan<textarea minLength={10} maxLength={1000} name="comment" required rows={3} /></label><Button type="submit">Kirim ulasan</Button></form>}{booking.status === "COMPLETED" && booking.reviews.length > 0 && <p className="owner-success">Ulasanmu sudah tercatat.</p>}</div></section>
    </main>
  );
}
