import { SiteHeader } from "@/components/site-header";
import { requireRole } from "@/lib/authorization";
import { formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export default async function OwnerEarningsPage() {
  const session = await requireRole("OWNER");
  const payouts = await prisma.payout.findMany({ where: { ownerId: session.user.id }, include: { booking: { select: { code: true, item: { select: { title: true } } } } }, orderBy: { createdAt: "desc" } });
  const totalPaid = payouts.filter((entry) => entry.status === "PAID").reduce((total, entry) => total + entry.amount, 0);
  return <main className="page-shell owner-dashboard"><SiteHeader /><section className="owner-page-heading"><div><span className="eyebrow">Ruang pemilik</span><h1>Pendapatan<span>.</span></h1><p>Total tercatat ditransfer: {formatRupiah(totalPaid)}.</p></div></section>{payouts.length ? <div className="owner-booking-list">{payouts.map((entry) => <article className="owner-booking-card" key={entry.id}><span className="eyebrow">{entry.booking.code} · {entry.status}</span><h2>{entry.booking.item.title}</h2><p>{formatRupiah(entry.amount)}</p>{entry.proofUrl && <a className="text-link" href={entry.proofUrl} rel="noreferrer" target="_blank">Bukti payout ↗</a>}</article>)}</div> : <div className="empty-results"><h2>Saldo tercatat setelah pesanan selesai.</h2></div>}</main>;
}
