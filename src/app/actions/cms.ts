"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { contentTypeSchema, themeTokensSchema, validateContentData } from "@/lib/cms-validation";
import { prisma } from "@/lib/prisma";

export async function saveContentSectionAction(formData: FormData): Promise<void> {
  const session = await requireRole("ADMIN");
  const input = z.object({ id: z.string().max(100).optional(), type: contentTypeSchema, order: z.coerce.number().int().min(0).max(999), visible: z.enum(["true", "false"]), status: z.enum(["DRAFT", "PUBLISHED"]), data: z.string().min(2).max(10_000) }).safeParse(Object.fromEntries(formData));
  if (!input.success) redirect("/admin/content?error=Data%20konten%20tidak%20valid");
  let decoded: unknown;
  try { decoded = JSON.parse(input.data.data) as unknown; } catch { redirect("/admin/content?error=JSON%20tidak%20dapat%20dibaca"); }
  const validated = validateContentData(input.data.type, decoded);
  if (!validated.success) redirect(`/admin/content?error=${encodeURIComponent(validated.error.issues[0]?.message ?? "Data section tidak valid")}`);
  const id = input.data.id || `cms-${randomUUID()}`;
  if (input.data.id) {
    const existing = await prisma.contentSection.findUnique({ where: { id }, select: { id: true } });
    if (!existing) redirect("/admin/content?error=Section%20tidak%20ditemukan");
  }
  await prisma.contentSection.upsert({ where: { id }, create: { id, page: "/", type: input.data.type, order: input.data.order, visible: input.data.visible === "true", status: input.data.status, data: validated.data }, update: { type: input.data.type, order: input.data.order, visible: input.data.visible === "true", status: input.data.status, data: validated.data } });
  await prisma.auditLog.create({ data: { actorId: session.user.id, action: input.data.status === "PUBLISHED" ? "CONTENT_SECTION_PUBLISHED" : "CONTENT_SECTION_SAVED_DRAFT", entity: "ContentSection", entityId: id, diff: { type: input.data.type, order: input.data.order, visible: input.data.visible === "true" } } });
  revalidatePath("/"); revalidatePath("/admin/content");
  redirect("/admin/content?notice=Section%20disimpan");
}

export async function saveThemeAction(formData: FormData): Promise<void> {
  const session = await requireRole("ADMIN");
  const input = z.object({ accent: z.string(), ink: z.string(), paper: z.string(), line: z.string(), displayFont: z.string(), bodyFont: z.string(), radius: z.string(), mode: z.string(), logoUrl: z.string().trim().max(2000) }).safeParse(Object.fromEntries(formData));
  if (!input.success) redirect("/admin/theme?error=Tema%20tidak%20valid");
  const tokens = themeTokensSchema.safeParse(input.data);
  const logoUrl = input.data.logoUrl === "" ? null : z.string().url().safeParse(input.data.logoUrl);
  if (!tokens.success || (logoUrl !== null && !logoUrl.success)) redirect("/admin/theme?error=Periksa%20warna%2C%20font%2C%20dan%20URL%20logo");
  await prisma.themeSetting.upsert({ where: { id: "default" }, create: { id: "default", tokens: tokens.data, logoUrl: logoUrl === null ? null : logoUrl.data }, update: { tokens: tokens.data, logoUrl: logoUrl === null ? null : logoUrl.data } });
  await prisma.auditLog.create({ data: { actorId: session.user.id, action: "THEME_PUBLISHED", entity: "ThemeSetting", entityId: "default", diff: { tokens: tokens.data, logoUrl: logoUrl === null ? null : logoUrl.data } } });
  revalidatePath("/"); revalidatePath("/admin/theme");
  redirect("/admin/theme?notice=Tema%20langsung%20diterbitkan");
}

export async function saveCategoryAction(formData: FormData): Promise<void> {
  const session = await requireRole("ADMIN");
  const input = z.object({ id: z.string().max(100).optional(), name: z.string().trim().min(2).max(60), slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), image: z.string().trim().max(2000), order: z.coerce.number().int().min(0).max(999), active: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(formData));
  if (!input.success) redirect("/admin/categories?error=Data%20kategori%20tidak%20valid");
  const image = input.data.image === "" ? null : z.string().url().safeParse(input.data.image);
  if (image !== null && !image.success) redirect("/admin/categories?error=URL%20gambar%20tidak%20valid");
  const data = { name: input.data.name, slug: input.data.slug, image: image === null ? null : image.data, order: input.data.order, active: input.data.active === "true" };
  const category = input.data.id ? await prisma.category.update({ where: { id: input.data.id }, data }) : await prisma.category.create({ data });
  await prisma.auditLog.create({ data: { actorId: session.user.id, action: input.data.id ? "CATEGORY_UPDATED" : "CATEGORY_CREATED", entity: "Category", entityId: category.id, diff: data } });
  revalidatePath("/"); revalidatePath("/explore"); revalidatePath("/admin/categories");
  redirect("/admin/categories?notice=Kategori%20disimpan");
}

export async function saveBusinessSettingsAction(formData: FormData): Promise<void> {
  const session = await requireRole("ADMIN");
  const parsed = z.object({ commissionRate: z.coerce.number().int().min(0).max(100), minimumRentalDays: z.coerce.number().int().min(1).max(90), lateFeeMultiplier: z.coerce.number().int().min(0).max(10), cleaningGapDays: z.coerce.number().int().min(0).max(30), ownerDecisionHours: z.coerce.number().int().min(1).max(168), paymentWindowMinutes: z.coerce.number().int().min(5).max(1440) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/admin/settings?error=Pengaturan%20bisnis%20tidak%20valid");
  const values = parsed.data;
  await prisma.$transaction([
    prisma.appSetting.upsert({ where: { key: "marketplace-defaults" }, create: { key: "marketplace-defaults", value: { commissionRate: values.commissionRate, minimumRentalDays: values.minimumRentalDays } }, update: { value: { commissionRate: values.commissionRate, minimumRentalDays: values.minimumRentalDays } } }),
    prisma.appSetting.upsert({ where: { key: "business-settings" }, create: { key: "business-settings", value: values }, update: { value: values } }),
    prisma.auditLog.create({ data: { actorId: session.user.id, action: "BUSINESS_SETTINGS_UPDATED", entity: "AppSetting", entityId: "business-settings", diff: values } }),
  ]);
  revalidatePath("/admin/settings");
  redirect("/admin/settings?notice=Pengaturan%20bisnis%20disimpan");
}

export async function saveMasterOptionAction(formData: FormData): Promise<void> {
  const session = await requireRole("ADMIN");
  const parsed = z.object({ id: z.string().max(100).optional(), group: z.enum(["size", "color", "city"]), value: z.string().trim().min(1).max(80), order: z.coerce.number().int().min(0).max(999), active: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/admin/categories?error=Master%20data%20tidak%20valid");
  const data = { group: parsed.data.group, value: parsed.data.value, order: parsed.data.order, active: parsed.data.active === "true" };
  const option = parsed.data.id ? await prisma.masterOption.update({ where: { id: parsed.data.id }, data }) : await prisma.masterOption.create({ data });
  await prisma.auditLog.create({ data: { actorId: session.user.id, action: parsed.data.id ? "MASTER_OPTION_UPDATED" : "MASTER_OPTION_CREATED", entity: "MasterOption", entityId: option.id, diff: data } });
  revalidatePath("/admin/categories"); revalidatePath("/explore");
  redirect("/admin/categories?notice=Master%20data%20disimpan");
}
