import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import "@/app/globals.css";
import { getThemeTokens } from "@/lib/theme";
import { SkipLink } from "@/components/skip-link";

export const metadata: Metadata = {
  title: "Loopwear — From your closet to someone else’s next look.",
  description: "Loopwear menghubungkan pemilik pakaian dengan orang yang ingin menyewa untuk momen berikutnya.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  openGraph: {
    title: "Loopwear — From your closet to someone else’s next look.",
    description: "Temukan pakaian untuk momen berikutnya, atau bagikan pakaian dari lemari Anda.",
    siteName: "Loopwear",
    locale: "id_ID",
    type: "website",
    images: [{ url: "/og-loopwear.svg", width: 1200, height: 630, alt: "Loopwear, pakaian yang terus punya cerita" }],
  },
  twitter: { card: "summary_large_image", title: "Loopwear", description: "From your closet to someone else’s next look.", images: ["/og-loopwear.svg"] },
};

export const dynamic = "force-dynamic";

type ThemeStyle = CSSProperties & {
  "--color-accent": string;
  "--color-ink": string;
  "--color-paper": string;
  "--color-line": string;
  "--font-display": string;
  "--font-body": string;
  "--radius-ui": string;
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const tokens = await getThemeTokens();
  const style: ThemeStyle = {
    "--color-accent": tokens.accent,
    "--color-ink": tokens.mode === "dark" ? "#f3f1eb" : tokens.ink,
    "--color-paper": tokens.mode === "dark" ? "#17161a" : tokens.paper,
    "--color-line": tokens.mode === "dark" ? "#45424a" : tokens.line,
    "--font-display": `"${tokens.displayFont}", Arial, sans-serif`,
    "--font-body": `"${tokens.bodyFont}", Arial, sans-serif`,
    "--radius-ui": tokens.radius === "sm" ? ".2rem" : tokens.radius === "md" ? ".5rem" : ".9rem",
  };

  return (
    <html lang="id" className={`font-sans${tokens.mode === "dark" ? " theme-dark" : ""}`}>
      <body style={style}><SkipLink />{children}</body>
    </html>
  );
}
