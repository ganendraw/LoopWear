"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { expireDueBookings } from "@/lib/bookings";
import { prisma } from "@/lib/prisma";

const createItemSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(20).max(3000),
  categoryId: z.string().min(1),
  size: z.string().trim().min(1).max(24),
  color: z.string().trim().min(1).max(40),
  condition: z.string().trim().min(2).max(80),
  pricePerDay: z.coerce.number().int().min(1000).max(5_000_000),
  deposit: z.coerce.number().int().min(0).max(50_000_000),
  chest: z.preprocess((value) => value === "" || value === null ? undefined : value, z.coerce.number().positive().max(300).optional()),
  waist: z.preprocess((value) => value === "" || value === null ? undefined : value, z.coerce.number().positive().max(300).optional()),
  hips: z.preprocess((value) => value === "" || value === null ? undefined : value, z.coerce.number().positive().max(300).optional()),
  length: z.preprocess((value) => value === "" || value === null ? undefined : value, z.coerce.number().positive().max(300).optional()),
});

export async function createOwnerItemAction(formData: FormData): Promise<void> {
  const session = await requireRole("OWNER");
  if (!session.user.emailVerified) redirect("/verify-email");
  const parsed = createItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/owner/items/new?error=Periksa%20kembali%20data%20pakaian");
  const input = parsed.data;
  const category = await prisma.category.findFirst({ where: { id: input.categoryId, active: true }, select: { id: true } });
  if (!category) redirect("/owner/items/new?error=Kategori%20tidak%20tersedia");
  const measurements = Object.fromEntries(Object.entries({ chest: input.chest, waist: input.waist, hips: input.hips, length: input.length }).filter((entry): entry is [string, number] => entry[1] !== undefined));
  const slug = `item-${randomUUID().slice(0, 8)}`;
  const item = await prisma.item.create({
    data: {
      ownerId: session.user.id,
      categoryId: category.id,
      title: input.title,
      slug,
      description: input.description,
      size: input.size,
      condition: input.condition,
      pricePerDay: input.pricePerDay,
      deposit: input.deposit,
      color: input.color,
      measurements,
      status: "DRAFT",
    },
    select: { id: true },
  });
  await prisma.auditLog.create({ data: { actorId: session.user.id, action: "ITEM_DRAFT_CREATED", entity: "Item", entityId: item.id } });
  revalidatePath("/owner");
  redirect(`/owner/items/${item.id}`);
}

export async function activateOwnerAccountAction(): Promise<void> {
  const session = await requireRole("RENTER");
  if (!session.user.emailVerified) redirect("/verify-email");
  if (session.user.roles.includes("OWNER")) redirect("/owner");
  const roles = Array.from(new Set([...session.user.roles, "RENTER", "OWNER"]));
  await prisma.$transaction([
    prisma.user.update({ where: { id: session.user.id }, data: { roles } }),
    prisma.auditLog.create({ data: { actorId: session.user.id, action: "OWNER_ROLE_ACTIVATED", entity: "User", entityId: session.user.id } }),
  ]);
  revalidatePath("/owner");
  redirect("/owner");
}

export async function submitOwnerItemAction(itemId: string): Promise<void> {
  const session = await requireRole("OWNER");
  if (!session.user.emailVerified) redirect("/verify-email");
  const item = await prisma.item.findFirst({ where: { id: itemId, ownerId: session.user.id, status: { in: ["DRAFT", "REJECTED"] } }, include: { images: true } });
  if (!item) redirect("/owner?error=Pakaian%20tidak%20dapat%20dikirim");
  if (!item.images.some((image) => image.view === "FRONT" && !image.placeholder)) redirect(`/owner/items/${itemId}?error=Unggah%20foto%20tampak%20depan%20terlebih%20dahulu`);
  await prisma.$transaction([
    prisma.item.update({ where: { id: item.id }, data: { status: "PENDING_REVIEW", moderationReason: null } }),
    prisma.auditLog.create({ data: { actorId: session.user.id, action: "ITEM_SUBMITTED_FOR_REVIEW", entity: "Item", entityId: item.id } }),
  ]);
  revalidatePath("/owner");
  revalidatePath("/admin/items");
  redirect("/owner?notice=Pakaian%20dikirim%20untuk%20moderasi");
}

export async function addAvailabilityBlockAction(itemId: string, formData: FormData): Promise<void> {
  const session = await requireRole("OWNER");
  if (!session.user.emailVerified) redirect("/verify-email");
  await expireDueBookings();
  const schema = z.object({ startDate: z.string().date(), endDate: z.string().date(), reason: z.string().trim().max(120).optional() });
  const parsed = schema.safeParse({ startDate: formData.get("startDate"), endDate: formData.get("endDate"), reason: formData.get("reason") || undefined });
  if (!parsed.success || (parsed.success && parsed.data.startDate > parsed.data.endDate)) redirect(`/owner/items/${itemId}?error=Rentang%20tanggal%20tidak%20valid`);
  const startDate = new Date(`${parsed.data.startDate}T00:00:00.000Z`);
  const endDate = new Date(`${parsed.data.endDate}T23:59:59.999Z`);
  const outcome = await prisma.$transaction(async (tx) => {
    const owned = await tx.$queryRaw<Array<{ id: string }>>`SELECT "id" FROM "Item" WHERE "id" = ${itemId} AND "ownerId" = ${session.user.id} FOR UPDATE`;
    if (!owned.length) return "missing";
    const overlap = await tx.availability.findFirst({ where: { itemId, startDate: { lte: endDate }, endDate: { gte: startDate } }, select: { id: true } });
    if (overlap) return "overlap";
    const booking = await tx.booking.findFirst({ where: { itemId, status: { in: ["REQUESTED", "APPROVED", "PAID", "HANDED_OVER", "RETURNED", "OVERDUE", "DISPUTED"] }, startDate: { lte: endDate }, endDate: { gte: startDate } }, select: { id: true } });
    if (booking) return "booked";
    await tx.availability.create({ data: { itemId, startDate, endDate, reason: parsed.data.reason || null } });
    return "ok";
  });
  if (outcome === "missing") redirect("/owner?error=Pakaian%20tidak%20ditemukan");
  if (outcome === "overlap") redirect(`/owner/items/${itemId}?error=Rentang%20tanggal%20bertumpuk`);
  if (outcome === "booked") redirect(`/owner/items/${itemId}?error=Rentang%20tanggal%20sedang%20dipesan`);
  revalidatePath(`/owner/items/${itemId}`);
  revalidatePath("/explore");
  redirect(`/owner/items/${itemId}?notice=Jadwal%20berhasil%20diblokir`);
}

export async function removeAvailabilityBlockAction(itemId: string, blockId: string): Promise<void> {
  const session = await requireRole("OWNER");
  if (!session.user.emailVerified) redirect("/verify-email");
  const owned = await prisma.availability.findFirst({ where: { id: blockId, itemId, item: { ownerId: session.user.id } }, select: { id: true } });
  if (!owned) redirect("/owner?error=Jadwal%20tidak%20ditemukan");
  await prisma.availability.delete({ where: { id: owned.id } });
  revalidatePath(`/owner/items/${itemId}`);
  revalidatePath("/explore");
  redirect(`/owner/items/${itemId}?notice=Jadwal%20blokir%20dihapus`);
}

export async function moderateOwnerItemAction(itemId: string, decision: "approve" | "reject", formData: FormData): Promise<void> {
  const session = await requireRole("ADMIN");
  const reason = z.string().trim().max(500).safeParse(formData.get("reason") ?? "");
  if (!reason.success || (decision === "reject" && reason.data.length < 8)) redirect("/admin/items?error=Alasan%20penolakan%20minimal%208%20karakter");
  const item = await prisma.item.findFirst({ where: { id: itemId, status: "PENDING_REVIEW" }, include: { images: true } });
  if (!item) redirect("/admin/items?error=Item%20sudah%20diproses%20atau%20tidak%20ditemukan");
  if (decision === "approve" && !item.images.some((image) => image.view === "FRONT" && !image.placeholder)) redirect("/admin/items?error=Foto%20depan%20asli%20belum%20tersedia");
  const status = decision === "approve" ? "PUBLISHED" : "REJECTED";
  await prisma.$transaction([
    prisma.item.update({ where: { id: item.id }, data: { status, moderationReason: decision === "reject" ? reason.data : null } }),
    prisma.auditLog.create({ data: { actorId: session.user.id, action: decision === "approve" ? "ITEM_APPROVED" : "ITEM_REJECTED", entity: "Item", entityId: item.id, diff: { status, reason: reason.data } } }),
  ]);
  revalidatePath("/admin/items");
  revalidatePath("/owner");
  revalidatePath("/explore");
  revalidatePath("/");
  redirect("/admin/items?notice=Moderasi%20berhasil%20disimpan");
}
