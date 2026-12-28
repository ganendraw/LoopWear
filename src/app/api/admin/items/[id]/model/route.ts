import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/authorization";
import { maxModelBytes, storeModel, validateGlb } from "@/lib/model-storage";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getActiveSession();
  if (!session?.user.roles.includes("ADMIN")) return NextResponse.json({ error: "Hanya admin dapat mengunggah model." }, { status: 403 });
  const { id } = await context.params;
  const item = await prisma.item.findUnique({ where: { id }, select: { id: true } });
  if (!item) return NextResponse.json({ error: "Pakaian tidak ditemukan." }, { status: 404 });
  if (Number(request.headers.get("content-length") ?? 0) > maxModelBytes + 1024 * 1024) return NextResponse.json({ error: "File GLB maksimal 5 MB." }, { status: 413 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("model");
  if (!(file instanceof File) || file.size > maxModelBytes || !file.name.toLowerCase().endsWith(".glb")) return NextResponse.json({ error: "Pilih file GLB maksimal 5 MB." }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validateGlb(bytes)) return NextResponse.json({ error: "File GLB tidak valid atau ukurannya melebihi 5 MB." }, { status: 415 });
  try {
    const url = await storeModel(id, Buffer.from(bytes));
    await prisma.$transaction([
      prisma.item.update({ where: { id }, data: { model3dUrl: url } }),
      prisma.auditLog.create({ data: { actorId: session.user.id, action: "ITEM_MODEL3D_UPLOADED", entity: "Item", entityId: id, diff: { sizeBytes: bytes.byteLength } } }),
    ]);
    return NextResponse.json({ uploaded: true }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Model 3D gagal disimpan." }, { status: 502 });
  }
}
