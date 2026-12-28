import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { AuthForm } from "@/components/auth-form";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ callbackURL?: string }> }) {
  const requestedCallback = (await searchParams).callbackURL;
  const callbackURL = requestedCallback?.startsWith("/") && !requestedCallback.startsWith("//") ? requestedCallback : "/auth/continue";
  return (
    <main className="page-shell">
      <SiteHeader />
      <section className="auth-card">
        <span className="eyebrow">Mulai di Loopwear</span>
        <h1>Beri ruang untuk look berikutnya.</h1>
        <p>Satu akun dapat digunakan untuk menyewa dan menjadi pemilik pakaian.</p>
        <AuthForm callbackURL={callbackURL} mode="register" />
        <div className="form-links"><span>Sudah punya akun?</span><Link className="text-link" href="/login">Masuk</Link></div>
      </section>
    </main>
  );
}
