import Link from "next/link";

export default function ItemNotFound() {
  return <main className="page-shell"><section className="empty-results"><span className="eyebrow">404 · Pakaian tidak ditemukan</span><h1>Item ini tidak ada di koleksi.</h1><Link className="text-link" href="/explore">Kembali ke koleksi</Link></section></main>;
}
