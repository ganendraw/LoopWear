export function sanitizeImage(bytes: Uint8Array): { bytes: Buffer; format: "png" | "webp" } {
  if (isPng(bytes)) return { bytes: stripPngMetadata(bytes), format: "png" };
  if (isWebp(bytes)) return { bytes: stripWebpMetadata(bytes), format: "webp" };
  throw new Error("Format gambar harus PNG atau WebP yang valid.");
}

function isPng(bytes: Uint8Array): boolean {
  return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
}

function isWebp(bytes: Uint8Array): boolean {
  return bytes.length >= 12 && Buffer.from(bytes.subarray(0, 4)).toString("ascii") === "RIFF" && Buffer.from(bytes.subarray(8, 12)).toString("ascii") === "WEBP";
}

function stripPngMetadata(bytes: Uint8Array): Buffer {
  const chunks: Buffer[] = [Buffer.from(bytes.subarray(0, 8))];
  const metadata = new Set(["eXIf", "iCCP", "tEXt", "zTXt", "iTXt", "tIME"]);
  let offset = 8;
  let ended = false;
  while (offset + 12 <= bytes.length) {
    const view = Buffer.from(bytes.buffer, bytes.byteOffset + offset, bytes.byteLength - offset);
    const size = view.readUInt32BE(0);
    const end = offset + 12 + size;
    if (end > bytes.length) throw new Error("File PNG rusak atau terpotong.");
    const kind = Buffer.from(bytes.subarray(offset + 4, offset + 8)).toString("ascii");
    if (!metadata.has(kind)) chunks.push(Buffer.from(bytes.subarray(offset, end)));
    offset = end;
    if (kind === "IEND") { ended = true; break; }
  }
  if (!ended || offset !== bytes.length) throw new Error("File PNG tidak valid.");
  return Buffer.concat(chunks);
}

function stripWebpMetadata(bytes: Uint8Array): Buffer {
  const source = Buffer.from(bytes);
  const chunks: Buffer[] = [];
  const metadata = new Set(["EXIF", "XMP ", "ICCP"]);
  let offset = 12;
  let hasImage = false;
  while (offset + 8 <= source.length) {
    const kind = source.subarray(offset, offset + 4).toString("ascii");
    const size = source.readUInt32LE(offset + 4);
    const end = offset + 8 + size + (size % 2);
    if (end > source.length) throw new Error("File WebP rusak atau terpotong.");
    const chunk = Buffer.from(source.subarray(offset, end));
    if (kind === "VP8 " || kind === "VP8L" || kind === "ANMF") hasImage = true;
    if (!metadata.has(kind)) {
      if (kind === "VP8X" && size >= 10) chunk[8] = chunk[8]! & ~0x2c;
      chunks.push(chunk);
    }
    offset = end;
  }
  if (!hasImage || offset !== source.length) throw new Error("File WebP tidak valid.");
  const header = Buffer.from("RIFF\0\0\0\0WEBP", "ascii");
  const body = Buffer.concat(chunks);
  header.writeUInt32LE(body.length + 4, 4);
  return Buffer.concat([header, body]);
}
