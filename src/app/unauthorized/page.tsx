import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <main className="page-shell">
      <section className="quiet-card">
        <span className="eyebrow">Akses akun</span>
        <h1>Halaman ini tidak tersedia untuk akun Anda.</h1>
        <Link className="text-link" href="/">Kembali ke beranda</Link>
      </section>
    </main>
  );
}
