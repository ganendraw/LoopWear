import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { AuthForm } from "@/components/auth-form";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <main className="page-shell">
      <SiteHeader />
      <section className="auth-card">
        <span className="eyebrow">Pemulihan akun</span>
        <h1>Password baru.</h1>
        <p>Pilih password sekurangnya delapan karakter.</p>
        <AuthForm mode="reset" token={token} />
        <div className="form-links"><Link className="text-link" href="/login">Kembali ke login</Link></div>
      </section>
    </main>
  );
}
