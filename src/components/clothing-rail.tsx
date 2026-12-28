"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import type { CatalogItem } from "@/lib/catalog";

type ClothingRailProps = { items: CatalogItem[] };

export function ClothingRail({ items }: ClothingRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  function moveRail(direction: -1 | 1) {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: direction * rail.clientWidth * 0.78, behavior: reduceMotion ? "auto" : "smooth" });
  }

  return (
    <div className="rail-wrap">
      <div className="rail-track" aria-hidden="true"><span /><span /></div>
      <div className="clothing-rail" ref={railRef} aria-label="Pilihan pakaian">
        {items.map((item, index) => {
          const front = item.images.find((image) => image.view === "FRONT") ?? item.images[0];
          const angle = item.images.find((image) => image.view === "ANGLE") ?? front;
          const source = front?.url ?? item.category.image ?? "/placeholders/dress.svg";
          const angleSource = angle?.url ?? source;
          return (
            <Link className="rail-item" href={`/item/${item.slug}`} key={item.id} aria-label={`Buka ${item.title}`}>
              <motion.div
                className="rail-garment"
                initial={false}
                animate={{ rotateY: -13, rotateZ: index % 2 === 0 ? -2 : 2, scale: 0.94 }}
                whileHover={{ rotateY: 0, rotateZ: 0, scale: 1.035 }}
                whileFocus={{ rotateY: 0, rotateZ: 0, scale: 1.035 }}
                whileTap={{ rotateY: 0, rotateZ: 0, scale: 1.035 }}
                transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 16 }}
                style={{ transformPerspective: 900 }}
              >
                <motion.span className="rail-image-layer" initial={false} whileHover={{ opacity: 0 }} whileFocus={{ opacity: 0 }} whileTap={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.18 }}>
                  <Image src={angleSource} alt="" aria-hidden="true" width={800} height={1000} sizes="(max-width: 640px) 72vw, 24vw" />
                </motion.span>
                <motion.span className="rail-image-layer rail-front-layer" initial={false} animate={{ opacity: 0 }} whileHover={{ opacity: 1 }} whileFocus={{ opacity: 1 }} whileTap={{ opacity: 1 }} transition={{ duration: reduceMotion ? 0 : 0.22 }}>
                  <Image src={source} alt="" aria-hidden="true" width={800} height={1000} sizes="(max-width: 640px) 72vw, 24vw" />
                </motion.span>
                <span className="rail-hanger" aria-hidden="true"><i /><b /></span>
                {(item.placeholder || front?.placeholder) && <span className="rail-placeholder">Foto contoh</span>}
              </motion.div>
              <div className="rail-caption">
                <span className="rail-number">{String(index + 1).padStart(2, "0")}</span>
                <span className="rail-title">{item.title}</span>
                <span className="rail-color">{item.color}</span>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="rail-controls">
        <span>Geser untuk melihat koleksi</span>
        <div>
          <Button aria-label="Geser ke kiri" onClick={() => moveRail(-1)} size="icon" variant="outline">←</Button>
          <Button aria-label="Geser ke kanan" onClick={() => moveRail(1)} size="icon" variant="outline">→</Button>
        </div>
      </div>
    </div>
  );
}
