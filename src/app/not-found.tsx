import Link from "next/link";

export default function NotFound() {
  return <main className="page-shell error-page"><span className="eyebrow">404 · Loopwear</span><h1>Halaman tidak ditemukan<span>.</span></h1><p>Alamat ini tidak tersedia atau pakaian sudah tidak tayang.</p><Link className="detail-cta" href="/explore">Kembali ke koleksi ↗</Link></main>;
}
