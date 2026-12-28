import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return (
    <main className="page-shell">
      <SiteHeader />
      <section className="auth-card">
        <span className="eyebrow">Mulai di Loopwear</span>
        <h1>Beri ruang untuk look berikutnya.</h1>
        <p>Satu akun dapat digunakan untuk menyewa dan menjadi pemilik pakaian.</p>
        <AuthForm mode="register" />
        <div className="form-links"><span>Sudah punya akun?</span><Link className="text-link" href="/login">Masuk</Link></div>
      </section>
    </main>
  );
}
