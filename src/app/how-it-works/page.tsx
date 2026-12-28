import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { getLandingData } from "@/lib/content";

export const metadata: Metadata = { title: "Cara kerja sewa pakaian · Loopwear", description: "Enam langkah menyewa dan berbagi pakaian di Loopwear.", openGraph: { title: "Cara kerja Loopwear", description: "Enam langkah menyewa dan berbagi pakaian." } };
export default async function HowItWorksPage() {
  const data = await getLandingData();
  return <main className="page-shell owner-dashboard"><SiteHeader /><section className="owner-page-heading"><div><span className="eyebrow">Loopwear · Panduan</span><h1>Pakai. Kembalikan. Ulangi<span>.</span></h1><p>Alur sewa di Loopwear, dari memilih tanggal sampai pakaian kembali.</p></div></section><ol className="how-list how-page-list">{data.steps.map((step) => <li key={step.number}><span>{String(step.number).padStart(2, "0")}</span><p>{step.description}</p><b aria-hidden="true">↗</b></li>)}</ol><Link className="detail-cta" href="/explore">Jelajahi koleksi ↗</Link></main>;
}
