"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

export function OwnerPhotoUploadForm({ itemId }: { itemId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/owner/items/${itemId}/images`, { method: "POST", body: new FormData(form) });
      const payload: unknown = await response.json();
      if (!response.ok || typeof payload !== "object" || payload === null || !("uploaded" in payload)) {
        const text = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string" ? payload.error : "Foto gagal disimpan.";
        throw new Error(text);
      }
      const views = Array.isArray(payload.uploaded) ? payload.uploaded.join(", ").toLowerCase() : "";
      setMessage(`Foto ${views} berhasil disimpan.`);
      form.reset();
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Foto gagal disimpan.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="owner-upload-form" encType="multipart/form-data" onSubmit={upload}>
      <label>Serong<input accept="image/png,image/webp" name="angle" type="file" /></label>
      <label>Depan<input accept="image/png,image/webp" name="front" type="file" /></label>
      <label>Belakang<input accept="image/png,image/webp" name="back" type="file" /></label>
      <Button disabled={busy} size="lg" type="submit">{busy ? "Mengunggah…" : "Unggah foto"}</Button>
      {message && <p aria-live="polite" className={message.includes("berhasil") ? "owner-success" : "owner-error"}>{message}</p>}
    </form>
  );
}
