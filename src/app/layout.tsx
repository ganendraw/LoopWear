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
      <body style={style}>{children}</body>
    </html>
  );
}
