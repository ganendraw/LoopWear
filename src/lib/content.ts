import "server-only";

import { z } from "zod";
import { getFeaturedItems } from "@/lib/catalog";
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

const stepSchema = z.object({ number: z.number().int().positive(), description: z.string().min(1).max(300) });
const faqSchema = z.object({ question: z.string().min(1).max(180), answer: z.string().min(1).max(500) });
const testimonialSchema = z.object({ label: z.string(), quote: z.string(), author: z.string(), placeholder: z.boolean() });
const ownerCtaSchema = z.object({ eyebrow: z.string(), title: z.string(), description: z.string(), action: z.string() });
const defaultTestimonial = { label: "Konten contoh", quote: "Pakaian favorit dapat menjalani lebih banyak cerita bersama komunitas.", author: "Contoh anggota Loopwear", placeholder: true };
const defaultOwnerCta = { eyebrow: "Untuk pemilik", title: "Buka ruang untuk cerita berikutnya", description: "Bagikan pakaian yang jarang dipakai agar bisa dinikmati orang lain.", action: "Mulai jadi pemilik" };

export async function getLandingData() {
  const [sections, categories, items, itemCount] = await Promise.all([
    prisma.contentSection.findMany({ where: { page: "/", visible: true, status: "PUBLISHED" }, orderBy: { order: "asc" } }),
    prisma.category.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    getFeaturedItems(4),
    prisma.item.count({ where: { status: "PUBLISHED" } }),
  ]);

  const sectionByType = (type: string) => sections.find((section) => section.type === type)?.data;
  const steps = sections.filter((section) => section.type === "how-it-works-step")
    .flatMap((section) => { const parsed = stepSchema.safeParse(section.data); return parsed.success ? [parsed.data] : []; })
    .sort((a, b) => a.number - b.number);
  const faqs = sections.filter((section) => section.type === "faq")
    .flatMap((section) => { const parsed = faqSchema.safeParse(section.data); return parsed.success ? [parsed.data] : []; });

  return {
    hero: heroSchema.parse(sectionByType("hero") ?? defaultHero),
    steps,
    faqs,
    testimonial: testimonialSchema.parse(sectionByType("testimonial") ?? defaultTestimonial),
    ownerCta: ownerCtaSchema.parse(sectionByType("owner-cta") ?? defaultOwnerCta),
    categories,
    items,
    itemCount,
  };
}
