import { z } from "zod";

export const contentDataSchemas = {
  hero: z.object({ eyebrow: z.string().trim().min(1).max(80), title: z.string().trim().min(1).max(120), description: z.string().trim().min(1).max(500), image: z.string().url().nullable(), placeholder: z.boolean() }),
  faq: z.object({ question: z.string().trim().min(1).max(180), answer: z.string().trim().min(1).max(500) }),
  "how-it-works-step": z.object({ number: z.number().int().positive().max(20), description: z.string().trim().min(1).max(300) }),
  testimonial: z.object({ label: z.string().trim().min(1).max(80), quote: z.string().trim().min(1).max(500), author: z.string().trim().min(1).max(120), placeholder: z.boolean() }),
  "owner-cta": z.object({ eyebrow: z.string().trim().min(1).max(80), title: z.string().trim().min(1).max(120), description: z.string().trim().min(1).max(500), action: z.string().trim().min(1).max(80) }),
} as const;

export const contentTypeSchema = z.enum(["hero", "faq", "how-it-works-step", "testimonial", "owner-cta"]);
export type ContentType = z.infer<typeof contentTypeSchema>;

export function validateContentData(type: ContentType, raw: unknown) {
  return contentDataSchemas[type].safeParse(raw);
}

export const themeTokensSchema = z.object({
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  ink: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  paper: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  line: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  displayFont: z.enum(["Space Grotesk", "Manrope", "Arial"]),
  bodyFont: z.enum(["Space Grotesk", "Manrope", "Arial"]),
  radius: z.enum(["sm", "md", "lg"]),
  mode: z.enum(["light", "dark"]),
});
