import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import "@/app/globals.css";
import { getThemeTokens } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Loopwear — From your closet to someone else’s next look.",
  description: "Loopwear menghubungkan pemilik pakaian dengan orang yang ingin menyewa untuk momen berikutnya.",
};

export const dynamic = "force-dynamic";

type ThemeStyle = CSSProperties & {
  "--color-accent": string;
  "--color-ink": string;
  "--color-paper": string;
  "--color-line": string;
  "--font-display": string;
  "--font-body": string;
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const tokens = await getThemeTokens();
  const style: ThemeStyle = {
    "--color-accent": tokens.accent,
    "--color-ink": tokens.ink,
    "--color-paper": tokens.paper,
    "--color-line": tokens.line,
    "--font-display": `"${tokens.displayFont}", Arial, sans-serif`,
    "--font-body": `"${tokens.bodyFont}", Arial, sans-serif`,
  };

  return (
    <html lang="id" className="font-sans">
      <body style={style}>{children}</body>
    </html>
  );
}
