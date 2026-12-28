import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/authorization";
import { formatRupiah, formatStatus } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function OwnerPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const session = await requireRole("OWNER");
  const [items, query] = await Promise.all([
    prisma.item.findMany({ where: { ownerId: session.user.id }, include: { category: true }, orderBy: { updatedAt: "desc" } }),
    searchParams,
  ]);
  return (
    <main className="page-shell owner-dashboard">
      <SiteHeader />
      <section className="owner-page-heading"><div><span className="eyebrow">Ruang pemilik</span><h1>Halo, {session.user.name}<span>.</span></h1><p>Atur pakaian, foto, dan tanggal yang ingin kamu blokir.</p></div><Link href="/owner/items/new"><Button size="lg">Daftarkan pakaian <span aria-hidden="true">↗</span></Button></Link></section>
      {query.error && <p aria-live="polite" className="owner-error">{query.error}</p>}{query.notice && <p aria-live="polite" className="owner-success">{query.notice}</p>}
      <section className="owner-list-section"><div className="owner-list-heading"><div><span className="eyebrow">Inventaris</span><h2>{items.length} pakaian di lemari</h2></div></div>
        {items.length ? <div className="owner-item-list">{items.map((item) => <Link className="owner-item-row" href={`/owner/items/${item.id}`} key={item.id}><div><span className="eyebrow">{item.category.name}</span><h3>{item.title}</h3><p>{formatRupiah(item.pricePerDay)} / hari</p></div><span className={`status-pill status-${item.status.toLowerCase()}`}>{formatStatus(item.status)}</span><span className="owner-row-arrow" aria-hidden="true">↗</span></Link>)}</div> : <div className="empty-results"><span className="eyebrow">Mulai dari lemarimu</span><h2>Belum ada pakaian terdaftar.</h2><p>Buat draft, tambahkan foto tampak depan, lalu kirim ke admin untuk ditinjau.</p><Link className="text-link" href="/owner/items/new">Daftarkan pakaian pertama ↗</Link></div>}
      </section>
    </main>
  );
}
