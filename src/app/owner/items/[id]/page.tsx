import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addAvailabilityBlockAction, removeAvailabilityBlockAction, submitOwnerItemAction } from "@/app/actions/items";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { OwnerPhotoUploadForm } from "@/components/owner-photo-upload-form";
import { requireRole } from "@/lib/authorization";
import { formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function OwnerItemPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; notice?: string }> }) {
  const session = await requireRole("OWNER");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const item = await prisma.item.findFirst({ where: { id, ownerId: session.user.id }, include: { category: true, images: { orderBy: { order: "asc" } }, availability: { orderBy: { startDate: "asc" } } } });
  if (!item) notFound();
  const uploadLocked = item.status !== "DRAFT" && item.status !== "REJECTED";
  return (
    <main className="page-shell owner-dashboard">
      <SiteHeader />
      <div className="owner-detail-top"><Link className="text-link" href="/owner">← Dashboard</Link><span className={`status-pill status-${item.status.toLowerCase()}`}>{item.status.replaceAll("_", " ")}</span></div>
      <section className="owner-item-heading"><div><span className="eyebrow">{item.category.name} · Draft pakaian</span><h1>{item.title}<span>.</span></h1><p>{formatRupiah(item.pricePerDay)} / hari · Deposit {formatRupiah(item.deposit)}</p></div></section>
      {query.error && <p aria-live="polite" className="owner-error">{query.error}</p>}{query.notice && <p aria-live="polite" className="owner-success">{query.notice}</p>}{item.moderationReason && <p className="owner-error">Catatan admin: {item.moderationReason}</p>}
      <section className="owner-edit-grid">
        <div className="owner-panel"><span className="eyebrow">Foto pakaian</span><h2>Depan wajib, serong dan belakang disarankan.</h2><p>PNG/WebP, maksimal 5 MB per foto. Metadata lokasi dan kamera dihapus saat pemrosesan.</p>
          <div className="owner-image-grid">{(["ANGLE", "FRONT", "BACK"] as const).map((view) => { const image = item.images.find((candidate) => candidate.view === view); return <div className="owner-image-slot" key={view}>{image ? <Image alt={`${view.toLowerCase()} pakaian`} fill sizes="(max-width: 700px) 30vw, 16vw" src={image.url} /> : <span>Belum diunggah</span>}<b>{view === "ANGLE" ? "Serong" : view === "FRONT" ? "Depan" : "Belakang"}</b></div>; })}</div>
          {uploadLocked ? <p className="owner-muted">Foto terkunci selama moderasi atau setelah pakaian terbit.</p> : <OwnerPhotoUploadForm itemId={item.id} />}
        </div>
        <div className="owner-panel"><span className="eyebrow">Kalender pemilik</span><h2>Blokir tanggal pakaian tidak tersedia.</h2><form action={addAvailabilityBlockAction.bind(null, item.id)} className="owner-block-form"><label>Dari<input name="startDate" required type="date" /></label><label>Sampai<input name="endDate" required type="date" /></label><label>Catatan<input maxLength={120} name="reason" placeholder="Opsional" /></label><Button type="submit" variant="outline">Blokir tanggal</Button></form>
          {item.availability.length ? <ul className="owner-block-list">{item.availability.map((block) => <li key={block.id}><span>{block.startDate.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })} – {block.endDate.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}<small>{block.reason ?? "Tidak tersedia"}</small></span><form action={removeAvailabilityBlockAction.bind(null, item.id, block.id)}><Button aria-label="Hapus blok tanggal" size="sm" type="submit" variant="ghost">Hapus</Button></form></li>)}</ul> : <p className="owner-muted">Belum ada tanggal yang diblokir.</p>}
        </div>
      </section>
      {(item.status === "DRAFT" || item.status === "REJECTED") && <form action={submitOwnerItemAction.bind(null, item.id)} className="owner-submit-row"><p>Admin akan meninjau informasi dan foto sebelum pakaian terlihat di katalog.</p><Button size="lg" type="submit">Kirim untuk moderasi <span aria-hidden="true">↗</span></Button></form>}
    </main>
  );
}
