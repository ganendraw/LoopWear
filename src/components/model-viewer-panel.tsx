"use client";

import Script from "next/script";
import { createElement, useState } from "react";

const viewerScript = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js";
export function ModelViewerPanel({ src, title }: { src: string; title: string }) {
  const [active, setActive] = useState(false);
  return <section className="model-viewer-panel"><details onToggle={(event) => setActive(event.currentTarget.open)}><summary>Lihat model 3D (opsional)</summary>{active && <><Script src={viewerScript} type="module" /><div className="model-viewer-frame">{createElement("model-viewer", { src, alt: `Model 3D ${title}`, "camera-controls": true, "touch-action": "pan-y", loading: "lazy", "shadow-intensity": "0.6", style: { width: "100%", height: "min(70vh, 38rem)", backgroundColor: "#eeece5" } })}</div></>}</details></section>;
}
