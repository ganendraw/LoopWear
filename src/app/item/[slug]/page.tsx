import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createBookingAction } from "@/app/actions/bookings";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { getActiveSession } from "@/lib/authorization";
import { getCatalogItem, getFeaturedItems } from "@/lib/catalog";
import { todayInJakarta } from "@/lib/bookings";
import { formatCalendarDate, formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { ModelViewerPanel } from "@/components/model-viewer-panel";

type ItemPageProps = { params: Promise<{ slug: string }>; searchParams: Promise<{ bookingError?: string }> };

export async function generateMetadata({ params }: ItemPageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await getCatalogItem(slug);
  if (!item) return { title: "Pakaian tidak ditemukan · Loopwear" };
  return {
    title: `${item.title} · Loopwear`,
    description: `${item.title}, ukuran ${item.size}, tersedia untuk disewa mulai ${formatRupiah(item.pricePerDay)} per hari.`,
    openGraph: { title: `${item.title} · Loopwear`, description: item.description },
  };
}

export default async function ItemPage({ params, searchParams }: ItemPageProps) {
  const [{ slug }, query, session] = await Promise.all([params, searchParams, getActiveSession()]);
  const item = await getCatalogItem(slug);
  if (!item) notFound();
  const reviews = await prisma.review.findMany({ where: { booking: { itemId: item.id } }, include: { author: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 20 });

  const front = item.images.find((image) => image.view === "FRONT") ?? item.images[0];
  const back = item.images.find((image) => image.view === "BACK") ?? front;
  const image = front?.url ?? item.category.image ?? "/placeholders/dress.svg";
  const related = (await getFeaturedItems(8)).filter((candidate) => candidate.id !== item.id && candidate.categoryId === item.categoryId).slice(0, 4);

  return (
    <main className="page-shell detail-page">
      <SiteHeader />
      <div className="detail-breadcrumb"><Link href="/explore">Koleksi</Link><span>/</span><span>{item.category.name}</span></div>
      <section className="detail-layout">
        <ProductGallery front={image} back={back?.url ?? image} placeholder={item.placeholder || front?.placeholder || back?.placeholder || false} title={item.title} />
        <div className="detail-copy">
          <span className="eyebrow">{item.category.name} · {item.condition}</span>
          <h1>{item.title}<span>.</span></h1>
          <p className="detail-owner">Dipinjamkan oleh <strong>{item.owner.name}</strong>{item.owner.city ? ` · ${item.owner.city}` : ""}</p>
          <p className="detail-description">{item.description}</p>
          <div className="detail-price"><strong>{formatRupiah(item.pricePerDay)}</strong><span> / hari</span></div>
          <div className="detail-spec-grid">
            <div><span>Ukuran</span><strong>{item.size}</strong></div>
            <div><span>Warna</span><strong>{item.color}</strong></div>
            <div><span>Deposit</span><strong>{formatRupiah(item.deposit)}</strong></div>
            <div><span>Kondisi</span><strong>{item.condition}</strong></div>
            {item.measurements && typeof item.measurements === "object" && !Array.isArray(item.measurements) && (
              Object.entries(item.measurements).map(([label, value]) => (
                <div key={label}><span>{label === "chest" ? "Lingkar dada" : label === "length" ? "Panjang" : label}</span><strong>{String(value)} cm</strong></div>
              ))
            )}
          </div>
          <section className="booking-panel" aria-labelledby="booking-heading">
            <span className="eyebrow">Pilih tanggal sewa</span><h2 id="booking-heading">Bawa look ini ke momenmu<span>.</span></h2>
            {query.bookingError && <p aria-live="polite" className="owner-error">{query.bookingError}</p>}
            {session?.user.id === item.owner.id ? <p className="detail-note">Kamu pemilik pakaian ini. Gunakan akun penyewa lain untuk mengajukan booking.</p> : session && !session.user.emailVerified ? <Link className="detail-cta" href="/verify-email">Verifikasi email untuk menyewa ↗</Link> : session && session.user.roles.includes("RENTER") ? <form action={createBookingAction.bind(null, item.id, item.slug)} className="booking-form"><label>Mulai<input min={todayInJakarta()} name="startDate" required type="date" /></label><label>Selesai<input min={todayInJakarta()} name="endDate" required type="date" /></label><label>Serah terima<select defaultValue="PICKUP" name="deliveryMethod"><option value="PICKUP">Ambil sendiri</option><option value="DELIVERY">Dikirim (ongkir dikonfirmasi pemilik)</option></select></label><p>Harga dan deposit dikunci saat pengajuan. Ongkir dikonfirmasi pemilik sebelum pembayaran.</p><Button className="booking-submit" size="lg" type="submit">Ajukan sewa <span aria-hidden="true">↗</span></Button></form> : <Link className="detail-cta" href={`/login?callbackURL=${encodeURIComponent(`/item/${item.slug}`)}`}>Masuk untuk menyewa <span aria-hidden="true">↗</span></Link>}
          </section>
          {item.model3dUrl && <ModelViewerPanel src={item.model3dUrl} title={item.title} />}
          {item.availability.length > 0 && <section className="detail-availability"><span className="eyebrow">Jadwal pemilik</span><h2>Tanggal yang sedang diblokir</h2><ul>{item.availability.map((block, index) => <li key={`${block.startDate.toISOString()}-${index}`}>{formatCalendarDate(block.startDate)} – {formatCalendarDate(block.endDate)}</li>)}</ul></section>}
          <p className="placeholder-disclosure">{item.placeholder ? "Gambar di atas adalah ilustrasi contoh. Foto produk asli belum diunggah." : "Foto produk dari pemilik Loopwear."}</p>
        </div>
      </section>
      <section className="detail-owner-card">
        <div className="owner-monogram" aria-hidden="true">{item.owner.name.slice(0, 1).toUpperCase()}</div>
        <div><span className="eyebrow">Pemilik pakaian</span><h2>{item.owner.name}</h2><p>{item.owner.city ?? "Indonesia"} · anggota Loopwear</p></div>
        <Image alt="" aria-hidden="true" className="owner-card-mark" height={72} src={item.category.image ?? "/placeholders/dress.svg"} width={58} />
      </section>
      <section className="detail-availability"><span className="eyebrow">Ulasan penyewa</span><h2>{reviews.length ? `${reviews.length} ulasan terverifikasi` : "Belum ada ulasan"}<span>.</span></h2>{reviews.length ? <div className="review-list">{reviews.map((review) => <article className="review-card" key={review.id}><strong>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</strong><p>{review.comment}</p><span>{review.author.name}</span></article>)}</div> : <p className="owner-muted">Ulasan muncul setelah transaksi selesai.</p>}</section>
      {related.length > 0 && (
        <section className="related-section">
          <div className="section-heading"><div><span className="eyebrow">Lihat juga</span><h2>Serupa dengan pilihanmu<span>.</span></h2></div><Link className="text-link" href={`/explore?category=${item.category.slug}`}>Semua {item.category.name}</Link></div>
          <div className="product-grid">{related.map((candidate, index) => <ProductCard index={index} item={candidate} key={candidate.id} />)}</div>
        </section>
      )}
    </main>
  );
}
