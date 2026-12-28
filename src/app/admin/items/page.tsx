import Image from "next/image";
import { moderateOwnerItemAction } from "@/app/actions/items";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/authorization";
import { formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { ModelUploadForm } from "@/components/model-upload-form";

export const dynamic = "force-dynamic";

export default async function AdminItemsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  await requireRole("ADMIN");
  const [items, models, query] = await Promise.all([
    prisma.item.findMany({ where: { status: "PENDING_REVIEW" }, include: { category: true, owner: { select: { name: true, email: true } }, images: { orderBy: { order: "asc" } } }, orderBy: { createdAt: "asc" } }),
    prisma.item.findMany({ where: { status: "PUBLISHED" }, select: { id: true, title: true, slug: true, model3dUrl: true }, orderBy: { updatedAt: "desc" }, take: 100 }),
    searchParams,
  ]);
  return (
    <main className="page-shell admin-dashboard"><SiteHeader /><section className="owner-page-heading"><div><span className="eyebrow">Moderasi · {items.length} listing</span><h1>Tinjau pakaian<span>.</span></h1><p>Hanya pakaian yang disetujui admin akan tampil untuk pembeli.</p></div></section>
      {query.error && <p aria-live="polite" className="owner-error">{query.error}</p>}{query.notice && <p aria-live="polite" className="owner-success">{query.notice}</p>}
      {items.length ? <div className="moderation-list">{items.map((item) => { const front = item.images.find((image) => image.view === "FRONT"); const approve = moderateOwnerItemAction.bind(null, item.id, "approve"); const reject = moderateOwnerItemAction.bind(null, item.id, "reject"); return <article className="moderation-card" key={item.id}><div className="moderation-visual">{front ? <Image alt={`Foto depan ${item.title}`} fill sizes="(max-width: 700px) 80vw, 26vw" src={front.url} /> : <span>Foto depan belum ada</span>}</div><div className="moderation-copy"><span className="eyebrow">{item.category.name} · {item.size}</span><h2>{item.title}</h2><p>{item.description}</p><dl><div><dt>Pemilik</dt><dd>{item.owner.name} · {item.owner.email}</dd></div><div><dt>Harga</dt><dd>{formatRupiah(item.pricePerDay)} / hari · Deposit {formatRupiah(item.deposit)}</dd></div><div><dt>Warna / kondisi</dt><dd>{item.color} · {item.condition}</dd></div></dl><form action={approve} className="moderation-reject-form"><Button type="submit">Setujui dan tayangkan</Button></form><form action={reject} className="moderation-reject-form"><label>Alasan bila ditolak<input minLength={8} maxLength={500} name="reason" placeholder="Jelaskan yang perlu diperbaiki" required /></label><Button type="submit" variant="outline">Tolak listing</Button></form></div></article>; })}</div> : <div className="empty-results"><span className="eyebrow">Antrean bersih</span><h2>Tidak ada listing menunggu moderasi.</h2><p>Listing yang dikirim pemilik akan muncul di halaman ini.</p></div>}
      <section className="owner-list-section"><span className="eyebrow">Level 2 · Model GLB</span><h2>Model 3D opsional</h2><p className="owner-muted">Unggah file GLB maksimal 5 MB. Model muncul di halaman pakaian dengan lazy load; foto tetap menjadi fallback.</p><div className="owner-booking-list">{models.map((item) => <article className="owner-booking-card" key={item.id}><h3><a href={`/item/${item.slug}`}>{item.title}</a></h3>{item.model3dUrl ? <p>Model tersedia.</p> : <p>Belum ada model; tampilan foto tetap aktif.</p>}<ModelUploadForm itemId={item.id} /></article>)}</div></section>
    </main>
  );
}
