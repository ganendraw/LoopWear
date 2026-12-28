"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";

type GalleryView = { front: string; back: string; placeholder: boolean; title: string };

export function ProductGallery({ front, back, placeholder, title }: GalleryView) {
  const [view, setView] = useState<"FRONT" | "BACK">("FRONT");
  const [zoomed, setZoomed] = useState(false);
  const reduceMotion = useReducedMotion();
  const source = view === "FRONT" ? front : back;

  return (
    <div className="detail-gallery">
      <div className="gallery-toolbar">
        <div className="gallery-toggle" aria-label="Pilih tampilan pakaian">
          <Button aria-pressed={view === "FRONT"} onClick={() => setView("FRONT")} size="sm" variant={view === "FRONT" ? "default" : "ghost"}>Depan</Button>
          <Button aria-pressed={view === "BACK"} onClick={() => setView("BACK")} size="sm" variant={view === "BACK" ? "default" : "ghost"}>Belakang</Button>
        </div>
        <Button aria-label={zoomed ? "Perkecil gambar" : "Perbesar gambar"} onClick={() => setZoomed((value) => !value)} size="icon" variant="outline">{zoomed ? "−" : "+"}</Button>
      </div>
      <div className={`gallery-image-area${zoomed ? " is-zoomed" : ""}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            className="gallery-image-frame"
            key={view}
            initial={{ opacity: 0, rotateY: reduceMotion ? 0 : 12, scale: 0.97 }}
            animate={{ opacity: 1, rotateY: 0, scale: zoomed ? 1.18 : 1 }}
            exit={{ opacity: 0, rotateY: reduceMotion ? 0 : -12, scale: 0.97 }}
            transition={{ duration: reduceMotion ? 0 : 0.26, ease: "easeOut" }}
          >
            <Image src={source} alt={`Ilustrasi placeholder tampak ${view === "FRONT" ? "depan" : "belakang"} — ${title}`} fill priority sizes="(max-width: 800px) 100vw, 55vw" />
          </motion.div>
        </AnimatePresence>
        {placeholder && <span className="gallery-placeholder-note">Foto produk belum tersedia · Ilustrasi contoh</span>}
      </div>
    </div>
  );
}
