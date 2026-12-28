import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { AuthForm } from "@/components/auth-form";
import { getEnvironment } from "@/lib/env";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackURL?: string }> }) {
  const env = getEnvironment();
  const requestedCallback = (await searchParams).callbackURL;
  const callbackURL = requestedCallback?.startsWith("/") && !requestedCallback.startsWith("//") ? requestedCallback : "/auth/continue";
  return (
    <main className="page-shell">
      <SiteHeader />
      <section className="auth-card">
        <span className="eyebrow">Akun Loopwear</span>
        <h1>Selamat datang kembali.</h1>
        <p>Masuk untuk melanjutkan perjalanan pakaian Anda.</p>
        <AuthForm mode="login" callbackURL={callbackURL} googleEnabled={Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)} />
        <div className="form-links">
          <Link className="text-link" href="/forgot-password">Lupa password?</Link>
          <Link className="text-link" href="/register">Buat akun</Link>
        </div>
      </section>
    </main>
  );
}
