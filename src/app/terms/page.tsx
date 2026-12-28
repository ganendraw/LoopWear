import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Ketentuan layanan · Loopwear", robots: { index: false, follow: false } };
export default function TermsPage() {
  return <main className="page-shell legal-page"><SiteHeader /><span className="eyebrow">Informasi layanan</span><h1>Ketentuan layanan<span>.</span></h1><p className="legal-draft">Halaman ketentuan final belum disiapkan. Loopwear perlu melengkapi dan meninjau dokumen ini sebelum transaksi nyata dibuka.</p></main>;
}
