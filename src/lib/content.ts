import "server-only";

import { z } from "zod";
import { prisma } from "@/lib/prisma";

const heroSchema = z.object({
  eyebrow: z.string().min(1).max(80),
  title: z.string().min(1).max(120),
  description: z.string().min(1).max(500),
  image: z.string().url().nullable(),
  placeholder: z.boolean(),
});

const defaultHero = heroSchema.parse({
  eyebrow: "Loopwear · Rental wardrobe",
  title: "Wear it. Pass it on.",
  description: "Temukan pakaian untuk momen berikutnya, atau bagikan potongan favorit dari lemari Anda.",
  image: null,
  placeholder: true,
});

export async function getLandingHero() {
  try {
    const section = await prisma.contentSection.findUnique({ where: { id: "landing-hero-seed" } });
    const result = heroSchema.safeParse(section?.data);
    return result.success ? result.data : defaultHero;
  } catch {
    return defaultHero;
  }
}
