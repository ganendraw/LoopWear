"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="page-shell error-page" role="alert"><span className="eyebrow">Loopwear · Ada kendala</span><h1>Halaman belum bisa dimuat<span>.</span></h1><p>Coba muat ulang. Pesanan dan pembayaran tidak dikonfirmasi dari halaman ini.</p><button onClick={() => reset()} type="button">Coba lagi</button></main>;
}
