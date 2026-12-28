import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getEnvironment } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export const maxItemImageBytes = 5 * 1024 * 1024;
export const itemImageViews = ["ANGLE", "FRONT", "BACK"] as const;
export type ItemImageView = (typeof itemImageViews)[number];

export async function consumeItemUploadQuota(userId: string): Promise<boolean> {
  const now = BigInt(Date.now());
  const cutoff = now - 60n * 60n * 1000n;
  const key = `item-upload:${userId}`;
  const rows = await prisma.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "RateLimit" ("id", "key", "count", "lastRequest")
    VALUES (${randomUUID()}, ${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."lastRequest" < ${cutoff} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "lastRequest" = ${now}
    WHERE "RateLimit"."count" < 12 OR "RateLimit"."lastRequest" < ${cutoff}
    RETURNING "count"
  `;
  return rows.length > 0;
}

export async function storeItemImage(itemId: string, view: ItemImageView, bytes: Buffer, format: "png" | "webp"): Promise<string> {
  const env = getEnvironment();
  if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(bytes)], { type: format === "png" ? "image/png" : "image/webp" }), `${view.toLowerCase()}.${format}`);
    form.set("folder", "loopwear/items");
    form.set("public_id", `${itemId}/${view.toLowerCase()}-${randomUUID()}`);
    form.set("transformation", "fl_force_strip");
    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(env.CLOUDINARY_CLOUD_NAME)}/image/upload`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${env.CLOUDINARY_API_KEY}:${env.CLOUDINARY_API_SECRET}`).toString("base64")}` },
      body: form,
    });
    const payload: unknown = await response.json();
    if (!response.ok || typeof payload !== "object" || payload === null || !("secure_url" in payload) || typeof payload.secure_url !== "string") {
      throw new Error("Cloudinary gagal menyimpan foto. Cek kredensial dan coba lagi.");
    }
    return payload.secure_url;
  }

  if (process.env.NODE_ENV !== "development") throw new Error("Set kredensial Cloudinary untuk upload di lingkungan non-lokal.");
  const fileName = `${randomUUID()}.${format}`;
  const uploadDirectory = join(process.cwd(), "public", "uploads", itemId);
  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(join(uploadDirectory, fileName), bytes, { flag: "wx" });
  return `/uploads/${itemId}/${fileName}`;
}
