import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { AuthForm } from "@/components/auth-form";

export default function ForgotPasswordPage() {
  return (
    <main className="page-shell">
      <SiteHeader />
      <section className="auth-card">
        <span className="eyebrow">Pemulihan akun</span>
        <h1>Atur ulang password.</h1>
        <p>Masukkan email akun. Jika cocok, kami akan mengirim tautan reset yang berlaku satu jam.</p>
        <AuthForm mode="forgot" />
        <div className="form-links"><Link className="text-link" href="/login">Kembali ke login</Link></div>
      </section>
    </main>
  );
}
