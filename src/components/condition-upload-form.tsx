"use client";

import { useState } from "react";

export function ConditionUploadForm({ code, stage }: { code: string; stage: "HANDOVER" | "RETURN" }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(formData: FormData) {
    setBusy(true);
    setMessage("");
    formData.set("stage", stage);
    try {
      const response = await fetch(`/api/bookings/${encodeURIComponent(code)}/condition`, { method: "POST", body: formData });
      const result: { error?: string; message?: string } = await response.json();
      setMessage(result.error ?? result.message ?? "Foto terkirim.");
      if (response.ok) window.location.reload();
    } catch { setMessage("Koneksi gagal. Coba lagi."); }
    finally { setBusy(false); }
  }
  return <form action={submit} className="condition-upload"><label>Foto kondisi {stage === "HANDOVER" ? "serah terima" : "pengembalian"}<input accept="image/png,image/webp" name="photo" required type="file" /></label><button disabled={busy} type="submit">{busy ? "Mengunggah…" : "Kirim foto"}</button>{message && <p aria-live="polite">{message}</p>}</form>;
}
