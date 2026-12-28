import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function VerifyEmailPage() {
  return (
    <main className="page-shell">
      <SiteHeader />
      <section className="quiet-card">
        <span className="eyebrow">Verifikasi email</span>
        <h1>Periksa kotak masuk Anda.</h1>
        <p>Gunakan tautan verifikasi Loopwear untuk mengaktifkan akun sebelum memesan atau mendaftarkan pakaian.</p>
        <Link className="text-link" href="/login">Kembali ke login</Link>
      </section>
    </main>
  );
}
