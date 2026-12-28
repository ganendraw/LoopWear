import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Kebijakan privasi · Loopwear", robots: { index: false, follow: false } };
export default function PrivacyPage() {
  return <main className="page-shell legal-page"><SiteHeader /><span className="eyebrow">Privasi & data</span><h1>Kebijakan privasi<span>.</span></h1><p className="legal-draft">Kebijakan privasi final belum disiapkan. Pengumpulan, penggunaan, penyimpanan, dan penghapusan data harus ditinjau Loopwear sebelum transaksi nyata dibuka.</p></main>;
}
