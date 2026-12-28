import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const [items, categories] = await Promise.all([
    prisma.item.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true }, orderBy: { updatedAt: "desc" } }),
    prisma.category.findMany({ where: { active: true }, select: { slug: true } }),
  ]);
  const fixed = ["", "/explore", "/how-it-works"].map((path) => ({ url: `${appUrl}${path}`, changeFrequency: "weekly" as const, priority: path === "" ? 1 : 0.7 }));
  return [...fixed, ...categories.map((category) => ({ url: `${appUrl}/explore?category=${encodeURIComponent(category.slug)}`, changeFrequency: "weekly" as const, priority: 0.6 })), ...items.map((item) => ({ url: `${appUrl}/item/${item.slug}`, lastModified: item.updatedAt, changeFrequency: "daily" as const, priority: 0.8 }))];
}
