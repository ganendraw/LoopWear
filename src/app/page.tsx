import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { getLandingHero } from "@/lib/content";

export default async function HomePage() {
  const hero = await getLandingHero();
  return (
    <main className="page-shell">
      <SiteHeader />
      <section className="page-intro" aria-labelledby="home-title">
        <span className="eyebrow">{hero.eyebrow}</span>
        <h1 id="home-title">{hero.title}</h1>
        <p>{hero.description}</p>
        <p><Link className={`${buttonVariants({ size: "lg" })} primary-button`} href="/register">Mulai di Loopwear</Link></p>
      </section>
    </main>
  );
}
