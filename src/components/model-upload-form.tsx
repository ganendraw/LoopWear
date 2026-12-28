"use client";

import { useState } from "react";

export function ModelUploadForm({ itemId }: { itemId: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(formData: FormData) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/items/${encodeURIComponent(itemId)}/model`, { method: "POST", body: formData });
      const result: { error?: string } = await response.json();
      setMessage(response.ok ? "Model tersimpan." : result.error ?? "Upload gagal.");
      if (response.ok) window.location.reload();
    } catch { setMessage("Koneksi gagal. Coba lagi."); }
    finally { setBusy(false); }
  }
  return <form action={submit} className="model-upload-form"><label>GLB opsional (maks. 5 MB)<input accept=".glb,model/gltf-binary" name="model" required type="file" /></label><button disabled={busy} type="submit">{busy ? "Mengunggah…" : "Simpan model"}</button>{message && <p aria-live="polite">{message}</p>}</form>;
}
