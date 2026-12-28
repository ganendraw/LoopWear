import "server-only";

import { z } from "zod";
import { themeTokensSchema } from "@/lib/cms-validation";
import { prisma } from "@/lib/prisma";

const fallbackTheme = themeTokensSchema.parse({
  accent: "#4579F5",
  ink: "#27252C",
  paper: "#F3F1EB",
  line: "#D8D4CA",
  displayFont: "Space Grotesk",
  bodyFont: "Manrope",
  radius: "sm",
  mode: "light",
});

export type ThemeTokens = z.infer<typeof themeTokensSchema>;

export async function getThemeTokens(): Promise<ThemeTokens & { logoUrl: string | null }> {
  try {
    const setting = await prisma.themeSetting.findUnique({ where: { id: "default" } });
    const parsed = themeTokensSchema.safeParse(setting?.tokens);
    const logo = z.string().url().safeParse(setting?.logoUrl);
    return { ...(parsed.success ? parsed.data : fallbackTheme), logoUrl: logo.success ? logo.data : null };
  } catch {
    return { ...fallbackTheme, logoUrl: null };
  }
}
