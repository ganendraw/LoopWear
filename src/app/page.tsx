import Image from "next/image";
import Link from "next/link";
import { ClothingRail } from "@/components/clothing-rail";
import { ProductCard } from "@/components/product-card";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { getLandingData } from "@/lib/content";

export default async function HomePage() {
  const data = await getLandingData();
  const heroItem = data.items[0];
  const heroImage = heroItem?.images.find((image) => image.view === "FRONT")?.url ?? heroItem?.category.image ?? "/placeholders/dress.svg";

  return (
    <main className="page-shell landing-page">
      <SiteHeader />
      <section aria-labelledby="home-title" className="home-hero">
        <div className="hero-copy">
          <span className="eyebrow hero-eyebrow"><i />{data.hero.eyebrow}</span>
          <h1 className="hero-title" id="home-title">{data.hero.title}<span>.</span></h1>
          <p className="hero-description">{data.hero.description}</p>
          <div className="hero-actions">
            <Link className={`${buttonVariants({ size: "lg" })} hero-primary`} href="/explore">Jelajahi koleksi <span aria-hidden="true">↗</span></Link>
            <Link className="hero-secondary" href="#how-it-works">Cara kerjanya <span aria-hidden="true">↓</span></Link>
          </div>
          <div className="hero-proof"><span className="proof-dots" aria-hidden="true"><i /><i /><i /></span><span>{data.itemCount} pakaian tersedia dari komunitas</span></div>
        </div>
        <div className="hero-art" aria-label="Ilustrasi contoh pakaian dari koleksi Loopwear" role="img">
          <div className="hero-art-orbit" />
          <div className="hero-art-image"><Image src={heroImage} alt="Ilustrasi placeholder pakaian dari koleksi Loopwear" fill priority sizes="(max-width: 700px) 85vw, 45vw" /></div>
          <span className="hero-art-label">{heroItem?.category.name ?? "Koleksi"} <b>·</b> {heroItem?.color ?? "Loopwear"}</span>
          <span className="hero-art-note">Ilustrasi contoh<br />foto menyusul</span>
          <span className="hero-art-index">01 <i>/</i> {String(data.items.length).padStart(2, "0")}</span>
        </div>
        <div className="hero-bottomline"><span>Dipakai lagi, ceritanya berlanjut.</span><span>Scroll untuk menemukan pakaianmu <b>↓</b></span></div>
      </section>

      <section aria-labelledby="rail-heading" className="landing-section rail-section" id="collection">
        <div className="section-heading rail-section-heading">
          <div><span className="eyebrow">Pilihan minggu ini · 01—04</span><h2 id="rail-heading">Beri ruang untuk<br />look berikutnya<span>.</span></h2></div>
          <Link className="section-link" href="/explore">Semua koleksi <span aria-hidden="true">↗</span></Link>
        </div>
        {data.items.length > 0 ? <ClothingRail items={data.items} /> : <div className="empty-results"><h3>Koleksi sedang disiapkan.</h3><p>Pakaian akan muncul setelah pemilik menambahkannya.</p></div>}
      </section>

      <section aria-labelledby="categories-heading" className="landing-section categories-section">
        <div className="section-heading"><div><span className="eyebrow">Cari berdasarkan momen</span><h2 id="categories-heading">Mulai dari kategori<span>.</span></h2></div><p>Setiap acara punya caranya sendiri untuk terasa istimewa.</p></div>
        <div className="category-grid">
          {data.categories.map((category, index) => (
            <Link className="category-tile" href={`/explore?category=${encodeURIComponent(category.slug)}`} key={category.id}>
              <div className="category-image-wrap"><Image alt={`Ilustrasi placeholder kategori ${category.name}`} className="category-image" fill sizes="(max-width: 600px) 46vw, 28vw" src={category.image ?? "/placeholders/dress.svg"} /></div>
              <span className="category-number">{String(index + 1).padStart(2, "0")}</span>
              <span className="category-name">{category.name}</span>
              <span aria-hidden="true" className="category-arrow">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="featured-heading" className="landing-section featured-section">
        <div className="section-heading"><div><span className="eyebrow">Ditemukan di Loopwear</span><h2 id="featured-heading">Pakaian yang punya<br />putaran baru<span>.</span></h2></div><Link className="section-link" href="/explore">Lihat semua pakaian <span aria-hidden="true">↗</span></Link></div>
        <div className="product-grid">{data.items.slice(0, 4).map((item, index) => <ProductCard index={index} item={item} key={item.id} />)}</div>
      </section>

      <section aria-labelledby="how-heading" className="landing-section how-section" id="how-it-works">
        <div className="how-intro"><span className="eyebrow">Sederhana dari awal</span><h2 id="how-heading">Pakai.<br />Kembalikan.<br /><span>Ulangi.</span></h2><p>Sebuah cara baru untuk menikmati pakaian yang sudah ada.</p></div>
        <ol className="how-list">
          {data.steps.map((step) => <li key={step.number}><span>{String(step.number).padStart(2, "0")}</span><p>{step.description}</p><b aria-hidden="true">↗</b></li>)}
        </ol>
      </section>

      <section aria-labelledby="quote-heading" className="quote-section">
        <span className="eyebrow" id="quote-heading">{data.testimonial.label}</span>
        <blockquote>“{data.testimonial.quote}”</blockquote>
        <p>{data.testimonial.author}</p>
      </section>

      <section aria-labelledby="faq-heading" className="landing-section faq-section">
        <div className="faq-heading"><span className="eyebrow">Sebelum mulai</span><h2 id="faq-heading">Yang sering<br />ditanyakan<span>.</span></h2><Link className="section-link" href="#how-it-works">Pelajari cara kerja <span aria-hidden="true">↗</span></Link></div>
        <div className="faq-list">{data.faqs.map((faq, index) => <details key={faq.question}><summary><span>{String(index + 1).padStart(2, "0")}</span>{faq.question}<b aria-hidden="true">+</b></summary><p>{faq.answer}</p></details>)}</div>
      </section>

      <section aria-labelledby="owner-cta-heading" className="owner-cta">
        <div><span className="eyebrow">{data.ownerCta.eyebrow}</span><h2 id="owner-cta-heading">{data.ownerCta.title}<span>.</span></h2><p>{data.ownerCta.description}</p></div>
        <Link className={`${buttonVariants({ size: "lg", variant: "outline" })} owner-cta-button`} href="/owner/start">{data.ownerCta.action} <span aria-hidden="true">↗</span></Link>
      </section>

      <footer className="site-footer"><Link className="wordmark" href="/">loop<span className="wordmark-accent">wear</span></Link><p>From your closet to someone else’s next look.</p><div><span>© Loopwear</span></div></footer>
    </main>
  );
}
