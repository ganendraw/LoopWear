"use client";

export function SkipLink() {
  return <a className="skip-link" href="#main-content" onClick={() => { const main = document.querySelector("main"); if (main) { main.id = "main-content"; main.tabIndex = -1; main.focus(); } }}>Lewati ke konten</a>;
}
