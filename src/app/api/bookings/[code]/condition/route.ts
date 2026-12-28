import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/authorization";
import { maxItemImageBytes, storeItemImage, consumeItemUploadQuota } from "@/lib/item-images";
import { sanitizeImage } from "@/lib/image-sanitize";
import { transitionBooking } from "@/lib/booking-machine";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export const runtime = "nodejs";
const paramsSchema = z.object({ code: z.string().min(8).max(50) });

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Masuk untuk mengunggah bukti kondisi." }, { status: 401 });
  const params = paramsSchema.safeParse(await context.params);
  if (!params.success) return NextResponse.json({ error: "Pesanan tidak valid." }, { status: 400 });
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Data unggahan tidak valid." }, { status: 400 });
  const stage = z.enum(["HANDOVER", "RETURN"]).safeParse(form.get("stage"));
  const file = form.get("photo");
  if (!stage.success || !(file instanceof File) || file.size < 1 || file.size > maxItemImageBytes || !["image/png", "image/webp"].includes(file.type)) return NextResponse.json({ error: "Pilih foto PNG/WebP maksimal 5 MB dan tahap yang valid." }, { status: 400 });
  const booking = await prisma.booking.findFirst({ where: { code: params.data.code, OR: [{ renterId: session.user.id }, { item: { ownerId: session.user.id } }] }, include: { item: { select: { id: true, ownerId: true } } } });
  if (!booking) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  const owner = booking.item.ownerId === session.user.id;
  const expected = stage.data === "HANDOVER" ? "PAID" : ["HANDED_OVER", "OVERDUE"].includes(booking.status);
  if (!expected || (stage.data === "HANDOVER" && booking.status !== "PAID")) return NextResponse.json({ error: "Tahap foto tidak sesuai status pesanan." }, { status: 409 });
  if (!await consumeItemUploadQuota(session.user.id)) return NextResponse.json({ error: "Batas unggah tercapai. Coba lagi satu jam lagi." }, { status: 429 });
  let sanitized: ReturnType<typeof sanitizeImage>;
  try {
    sanitized = sanitizeImage(new Uint8Array(await file.arrayBuffer()));
    if ((file.type === "image/png") !== (sanitized.format === "png")) return NextResponse.json({ error: "Isi file tidak cocok dengan format foto." }, { status: 415 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Foto tidak valid." }, { status: 400 }); }
  const url = await storeItemImage(`booking-${booking.code}`, stage.data === "HANDOVER" ? "ANGLE" : "BACK", sanitized.bytes, sanitized.format).catch(() => null);
  if (!url) return NextResponse.json({ error: "Foto gagal disimpan." }, { status: 502 });
  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.conditionPhoto.create({ data: { bookingId: booking.id, uploadedById: session.user.id, stage: stage.data, url } });
      const parties = await tx.conditionPhoto.findMany({ where: { bookingId: booking.id, stage: stage.data }, select: { uploadedById: true } });
      const hasRenter = parties.some((photo) => photo.uploadedById === booking.renterId);
      const hasOwner = parties.some((photo) => photo.uploadedById === booking.item.ownerId);
      if (!hasRenter || !hasOwner) return "Menunggu foto pihak lainnya.";
      const event = stage.data === "HANDOVER" ? "HAND_OVER" : "RETURN";
      const next = transitionBooking(booking.status, event);
      await tx.booking.update({ where: { id: booking.id }, data: { status: next } });
      await tx.auditLog.create({ data: { actorId: session.user.id, action: stage.data === "HANDOVER" ? "BOOKING_HANDED_OVER" : "BOOKING_RETURNED", entity: "Booking", entityId: booking.id, diff: { status: next } } });
      return stage.data === "HANDOVER" ? "Serah terima dikonfirmasi kedua pihak." : "Pengembalian dikonfirmasi kedua pihak.";
    });
    return NextResponse.json({ uploaded: true, message: result, owner });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return NextResponse.json({ error: "Kamu sudah mengunggah foto untuk tahap ini." }, { status: 409 });
    return NextResponse.json({ error: "Foto tersimpan, tetapi status pesanan gagal diperbarui. Hubungi admin." }, { status: 500 });
  }
}
