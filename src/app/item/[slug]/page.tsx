import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { SiteHeader } from "@/components/site-header";
import { getCatalogItem, getFeaturedItems } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";

type ItemPageProps = { params: Promise<{ slug: string }> };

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

export default async function ItemPage({ params }: ItemPageProps) {
  const { slug } = await params;
  const item = await getCatalogItem(slug);
  if (!item) notFound();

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
          <div className="detail-note"><span className="note-mark">i</span><p>Kalender ketersediaan dan pemesanan aktif akan tampil setelah alur booking siap.</p></div>
          <Link className="detail-cta" href={`/login?callbackURL=${encodeURIComponent(`/item/${item.slug}`)}`}>Masuk untuk menyewa <span aria-hidden="true">↗</span></Link>
          <p className="placeholder-disclosure">{item.placeholder ? "Gambar di atas adalah ilustrasi contoh. Foto produk asli belum diunggah." : "Foto produk dari pemilik Loopwear."}</p>
        </div>
      </section>
      <section className="detail-owner-card">
        <div className="owner-monogram" aria-hidden="true">{item.owner.name.slice(0, 1).toUpperCase()}</div>
        <div><span className="eyebrow">Pemilik pakaian</span><h2>{item.owner.name}</h2><p>{item.owner.city ?? "Indonesia"} · anggota Loopwear</p></div>
        <Image alt="" aria-hidden="true" className="owner-card-mark" height={72} src={item.category.image ?? "/placeholders/dress.svg"} width={58} />
      </section>
      {related.length > 0 && (
        <section className="related-section">
          <div className="section-heading"><div><span className="eyebrow">Lihat juga</span><h2>Serupa dengan pilihanmu<span>.</span></h2></div><Link className="text-link" href={`/explore?category=${item.category.slug}`}>Semua {item.category.name}</Link></div>
          <div className="product-grid">{related.map((candidate, index) => <ProductCard index={index} item={candidate} key={candidate.id} />)}</div>
        </section>
      )}
    </main>
  );
}
