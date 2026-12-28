import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/authorization";
import { itemImageViews, maxItemImageBytes, storeItemImage, consumeItemUploadQuota } from "@/lib/item-images";
import { sanitizeImage } from "@/lib/image-sanitize";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const session = await getActiveSession();
  if (!session || !session.user.roles.includes("OWNER")) return NextResponse.json({ error: "Masuk sebagai pemilik untuk mengunggah foto." }, { status: 401 });
  if (!session.user.emailVerified) return NextResponse.json({ error: "Verifikasi email sebelum mengunggah foto." }, { status: 403 });
  const { id } = await context.params;
  const item = await prisma.item.findFirst({ where: { id, ownerId: session.user.id, status: { in: ["DRAFT", "REJECTED"] } }, select: { id: true } });
  if (!item) return NextResponse.json({ error: "Draft pakaian tidak ditemukan." }, { status: 404 });
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 16 * 1024 * 1024) return NextResponse.json({ error: "Ukuran total foto maksimal 15 MB." }, { status: 413 });

  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Data unggahan tidak valid." }, { status: 400 }); }
  const images = [];
  for (const view of itemImageViews) {
    const candidate = form.get(view.toLowerCase());
    if (!(candidate instanceof File) || candidate.size === 0) continue;
    if (candidate.size > maxItemImageBytes) return NextResponse.json({ error: `Ukuran foto ${view.toLowerCase()} maksimal 5 MB.` }, { status: 413 });
    if (candidate.type !== "image/png" && candidate.type !== "image/webp") return NextResponse.json({ error: "Foto harus berformat PNG atau WebP." }, { status: 415 });
    try {
      const sanitized = sanitizeImage(new Uint8Array(await candidate.arrayBuffer()));
      if ((candidate.type === "image/png") !== (sanitized.format === "png")) return NextResponse.json({ error: "Isi file tidak cocok dengan format foto." }, { status: 415 });
      images.push({ view, bytes: sanitized.bytes, format: sanitized.format });
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : "Foto tidak valid." }, { status: 400 });
    }
  }
  if (images.length === 0) return NextResponse.json({ error: "Pilih minimal satu foto PNG atau WebP." }, { status: 400 });
  if (!await consumeItemUploadQuota(session.user.id)) return NextResponse.json({ error: "Batas unggah tercapai. Coba lagi satu jam lagi." }, { status: 429 });

  try {
    const uploaded = await Promise.all(images.map(async (image, order) => ({
      image,
      url: await storeItemImage(id, image.view, image.bytes, image.format),
      order,
    })));
    await prisma.$transaction([
      ...uploaded.map(({ image, url, order }) => prisma.itemImage.upsert({
        where: { itemId_view: { itemId: id, view: image.view } },
        update: { url, order, placeholder: false },
        create: { itemId: id, view: image.view, url, order, placeholder: false },
      })),
      prisma.item.update({ where: { id }, data: { placeholder: false } }),
    ]);
    return NextResponse.json({ uploaded: uploaded.map(({ image }) => image.view) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Foto gagal disimpan." }, { status: 502 });
  }
}
