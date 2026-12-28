"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

type AuthMode = "login" | "register" | "forgot" | "reset";

type AuthFormProps = {
  mode: AuthMode;
  token?: string;
  googleEnabled?: boolean;
};

export function AuthForm({ mode, token, googleEnabled = false }: AuthFormProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "").trim();

    try {
      if (mode === "register") {
        const result = await authClient.signUp.email({
          name,
          email,
          password,
          callbackURL: "/auth/continue",
        });
        if (result.error) throw new Error("Pendaftaran belum berhasil. Periksa data lalu coba lagi.");
        setSuccess(true);
        setMessage("Pendaftaran diterima. Buka tautan verifikasi yang dikirim ke email Anda.");
      } else if (mode === "login") {
        const result = await authClient.signIn.email({
          email,
          password,
          callbackURL: "/auth/continue",
        });
        if (result.error) throw new Error("Email atau password tidak cocok, atau email belum diverifikasi.");
        router.push("/auth/continue");
        router.refresh();
      } else if (mode === "forgot") {
        const result = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
        if (result.error) throw new Error("Permintaan belum dapat diproses. Silakan coba lagi nanti.");
        setSuccess(true);
        setMessage("Jika email tersebut terdaftar, tautan reset akan dikirim.");
      } else {
        if (!token) throw new Error("Tautan reset tidak lengkap atau sudah kedaluwarsa.");
        const result = await authClient.resetPassword({ newPassword: password, token });
        if (result.error) throw new Error("Tautan reset tidak valid atau sudah kedaluwarsa.");
        setSuccess(true);
        setMessage("Password berhasil diperbarui. Silakan masuk kembali.");
      }
    } catch (error) {
      setSuccess(false);
      setMessage(error instanceof Error ? error.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  const isRegister = mode === "register";
  const isLogin = mode === "login";
  const isForgot = mode === "forgot";
  const isReset = mode === "reset";
  const needsEmail = !isReset;
  const needsPassword = isLogin || isRegister || isReset;

  return (
    <form className="auth-form" onSubmit={submit}>
      {isRegister && (
        <div className="field">
          <label htmlFor="name">Nama</label>
          <input id="name" name="name" autoComplete="name" minLength={2} maxLength={80} required />
        </div>
      )}
      {needsEmail && (
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" maxLength={254} required />
        </div>
      )}
      {needsPassword && (
        <div className="field">
          <label htmlFor="password">{isReset ? "Password baru" : "Password"}</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isLogin ? "current-password" : "new-password"}
            minLength={8}
            maxLength={128}
            required
          />
        </div>
      )}
      <p aria-live="polite" className="form-message" style={success ? { color: "#285d35" } : undefined}>{message}</p>
      <Button className="h-12 w-full rounded-[.28rem] px-4" disabled={busy || success} size="lg" type="submit">
        {busy ? "Memproses…" : isLogin ? "Masuk" : isRegister ? "Buat akun" : isForgot ? "Kirim tautan reset" : "Simpan password baru"}
      </Button>
      {isLogin && googleEnabled && (
        <Button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const result = await authClient.signIn.social({ provider: "google", callbackURL: "/auth/continue" });
            if (result.error) setMessage("Google sign-in belum tersedia. Coba masuk dengan email dan password.");
            setBusy(false);
          }}
          className="h-12 w-full rounded-[.28rem] px-4"
          size="lg"
          variant="outline"
          type="button"
        >
          Lanjutkan dengan Google
        </Button>
      )}
    </form>
  );
}
