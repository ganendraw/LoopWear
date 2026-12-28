import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getEnvironment } from "@/lib/env";

export { maxModelBytes, validateGlb } from "@/lib/glb-validation";

export async function storeModel(itemId: string, bytes: Buffer): Promise<string> {
  const env = getEnvironment();
  if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(bytes)], { type: "model/gltf-binary" }), "model.glb");
    form.set("folder", "loopwear/models");
    form.set("public_id", `${itemId}/${randomUUID()}`);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(env.CLOUDINARY_CLOUD_NAME)}/raw/upload`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${env.CLOUDINARY_API_KEY}:${env.CLOUDINARY_API_SECRET}`).toString("base64")}` },
      body: form,
      signal: AbortSignal.timeout(20_000),
    });
    const data: unknown = await response.json();
    if (!response.ok || typeof data !== "object" || data === null || !("secure_url" in data) || typeof data.secure_url !== "string") throw new Error("Penyimpanan model 3D gagal.");
    return data.secure_url;
  }
  if (process.env.NODE_ENV !== "development") throw new Error("Set kredensial Cloudinary untuk upload model 3D non-lokal.");
  const folder = join(process.cwd(), "public", "uploads", "models", itemId);
  await mkdir(folder, { recursive: true });
  const name = `${randomUUID()}.glb`;
  await writeFile(join(folder, name), bytes, { flag: "wx" });
  return `/uploads/models/${itemId}/${name}`;
}
