import Link from "next/link";
import { requireRole } from "@/lib/authorization";
import { SiteHeader } from "@/components/site-header";
import { expireDueBookings } from "@/lib/bookings";
import { formatDateJakarta, formatRupiah, formatStatus } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await requireRole("RENTER");
  await expireDueBookings();
  const [bookings, query] = await Promise.all([
    prisma.booking.findMany({ where: { renterId: session.user.id }, include: { item: { select: { title: true, slug: true, category: { select: { name: true } } } } }, orderBy: { createdAt: "desc" }, take: 100 }),
    searchParams,
  ]);
  return (
    <main className="page-shell orders-page"><SiteHeader />
      <section className="owner-page-heading"><div><span className="eyebrow">Akun Loopwear</span><h1>Pesananmu<span>.</span></h1><p>Pantau permintaan sewa dan tenggat setiap pesanan.</p></div></section>
      {query.error && <p className="owner-error">{query.error}</p>}
      {bookings.length ? <div className="order-list">{bookings.map((booking) => <Link className="order-row" href={`/orders/${booking.code}`} key={booking.id}><div><span className="eyebrow">{booking.code} · {booking.item.category.name}</span><h2>{booking.item.title}</h2><p>{formatDateJakarta(booking.startDate)} – {formatDateJakarta(booking.endDate)}</p></div><div><span className={`status-pill status-${booking.status.toLowerCase()}`}>{formatStatus(booking.status)}</span><strong>{formatRupiah(booking.total)}</strong></div><span className="owner-row-arrow" aria-hidden="true">↗</span></Link>)}</div> : <div className="empty-results"><span className="eyebrow">Belum ada pesanan</span><h2>Pakaian untuk momen berikutnya ada di koleksi.</h2><Link className="text-link" href="/explore">Jelajahi koleksi ↗</Link></div>}
    </main>
  );
}
