import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const optionalMoney = z.preprocess(
  (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.coerce.number().int().min(0).max(5_000_000).optional(),
);
const optionalDate = z.preprocess(
  (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
);

export const catalogFilterSchema = z.object({
  q: z.string().trim().max(80).optional().default(""),
  category: z.string().trim().max(80).optional().default(""),
  size: z.string().trim().max(16).optional().default(""),
  color: z.string().trim().max(40).optional().default(""),
  city: z.string().trim().max(80).optional().default(""),
  minPrice: optionalMoney,
  maxPrice: optionalMoney,
  startDate: optionalDate,
  endDate: optionalDate,
  sort: z.enum(["newest", "price-low", "price-high"]).optional().default("newest"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
}).superRefine((value, context) => {
  for (const field of ["startDate", "endDate"] as const) {
    const date = value[field];
    if (date && Number.isNaN(Date.parse(`${date}T00:00:00.000Z`))) {
      context.addIssue({ code: "custom", path: [field], message: "Tanggal tidak valid." });
    }
  }
  if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
    context.addIssue({ code: "custom", path: ["maxPrice"], message: "Harga maksimum harus lebih besar." });
  }
  if (value.startDate && value.endDate && value.startDate > value.endDate) {
    context.addIssue({ code: "custom", path: ["endDate"], message: "Tanggal akhir harus setelah tanggal mulai." });
  }
});

export type CatalogFilters = z.infer<typeof catalogFilterSchema>;
const pageSize = 12;

const itemInclude = {
  category: true,
  owner: { select: { id: true, name: true, city: true } },
  images: { orderBy: { order: "asc" } },
} satisfies Prisma.ItemInclude;

export type CatalogItem = Prisma.ItemGetPayload<{ include: typeof itemInclude }>;

export function readQueryValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function getCatalogPage(rawFilters: Partial<Record<keyof CatalogFilters, string | string[] | undefined>>) {
  const normalized = Object.fromEntries(
    Object.entries(rawFilters).map(([key, value]) => [key, readQueryValue(value)]),
  );
  const parsed = catalogFilterSchema.safeParse(normalized);
  const filters: CatalogFilters = parsed.success ? parsed.data : catalogFilterSchema.parse({});

  const where: Prisma.ItemWhereInput = {
    status: "PUBLISHED",
    ...(filters.q
      ? { OR: [{ title: { contains: filters.q, mode: "insensitive" } }, { description: { contains: filters.q, mode: "insensitive" } }] }
      : {}),
    ...(filters.category ? { category: { slug: filters.category, active: true } } : {}),
    ...(filters.size ? { size: filters.size } : {}),
    ...(filters.color ? { color: { contains: filters.color, mode: "insensitive" } } : {}),
    ...(filters.city ? { owner: { city: { contains: filters.city, mode: "insensitive" } } } : {}),
    ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
      ? { pricePerDay: { ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}), ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}) } }
      : {}),
  };

  if (filters.startDate || filters.endDate) {
    const startDate = new Date(`${filters.startDate ?? filters.endDate}T00:00:00.000Z`);
    const endDate = new Date(`${filters.endDate ?? filters.startDate}T23:59:59.999Z`);
    where.availability = { none: { startDate: { lte: endDate }, endDate: { gte: startDate } } };
  }

  const orderBy: Prisma.ItemOrderByWithRelationInput = filters.sort === "price-low"
    ? { pricePerDay: "asc" }
    : filters.sort === "price-high"
      ? { pricePerDay: "desc" }
      : { createdAt: "desc" };

  const [items, total, categories, sizes, colors, cities, masterOptions] = await Promise.all([
    prisma.item.findMany({ where, include: itemInclude, orderBy, take: pageSize, skip: (filters.page - 1) * pageSize }),
    prisma.item.count({ where }),
    prisma.category.findMany({ where: { active: true }, orderBy: { order: "asc" }, select: { name: true, slug: true } }),
    prisma.item.findMany({ where: { status: "PUBLISHED" }, distinct: ["size"], select: { size: true }, orderBy: { size: "asc" } }),
    prisma.item.findMany({ where: { status: "PUBLISHED" }, distinct: ["color"], select: { color: true }, orderBy: { color: "asc" } }),
    prisma.user.findMany({ where: { status: "ACTIVE", city: { not: null }, items: { some: { status: "PUBLISHED" } } }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
    prisma.masterOption.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
  ]);

  return {
    items,
    total,
    pages: Math.max(1, Math.ceil(total / pageSize)),
    categories,
    sizes: masterOptions.filter((option) => option.group === "size").map((option) => option.value).length ? masterOptions.filter((option) => option.group === "size").map((option) => option.value) : sizes.map(({ size }) => size),
    colors: masterOptions.filter((option) => option.group === "color").map((option) => option.value).length ? masterOptions.filter((option) => option.group === "color").map((option) => option.value) : colors.map(({ color }) => color),
    cities: masterOptions.filter((option) => option.group === "city").map((option) => option.value).length ? masterOptions.filter((option) => option.group === "city").map((option) => option.value) : cities.flatMap(({ city }) => city ? [city] : []),
    filters,
  };
}

export async function getFeaturedItems(limit = 4): Promise<CatalogItem[]> {
  return prisma.item.findMany({ where: { status: "PUBLISHED" }, include: itemInclude, orderBy: { createdAt: "asc" }, take: limit });
}

export async function getCatalogItem(slug: string) {
  return prisma.item.findFirst({ where: { slug, status: "PUBLISHED" }, include: { ...itemInclude, availability: { orderBy: { startDate: "asc" }, select: { startDate: true, endDate: true } } } });
}
