import "server-only";

import { z } from "zod";
import { prisma } from "@/lib/prisma";

const themeSchema = z.object({
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  ink: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  paper: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  line: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  displayFont: z.enum(["Space Grotesk", "Manrope", "Arial"]),
  bodyFont: z.enum(["Space Grotesk", "Manrope", "Arial"]),
});

const fallbackTheme = themeSchema.parse({
  accent: "#4579F5",
  ink: "#27252C",
  paper: "#F3F1EB",
  line: "#D8D4CA",
  displayFont: "Space Grotesk",
  bodyFont: "Manrope",
});

export type ThemeTokens = z.infer<typeof themeSchema>;

export async function getThemeTokens(): Promise<ThemeTokens> {
  try {
    const setting = await prisma.themeSetting.findUnique({ where: { id: "default" } });
    const parsed = themeSchema.safeParse(setting?.tokens);
    return parsed.success ? parsed.data : fallbackTheme;
  } catch {
    return fallbackTheme;
  }
}
