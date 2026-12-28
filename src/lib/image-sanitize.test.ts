import { describe, expect, it } from "vitest";
import { sanitizeImage } from "@/lib/image-sanitize";

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function pngChunk(kind: string, data = Buffer.alloc(0)): Buffer {
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(kind, 4, 4, "ascii");
  data.copy(chunk, 8);
  return chunk;
}

function webpChunk(kind: string, data: Buffer): Buffer {
  const chunk = Buffer.alloc(8 + data.length + (data.length % 2));
  chunk.write(kind, 0, 4, "ascii");
  chunk.writeUInt32LE(data.length, 4);
  data.copy(chunk, 8);
  return chunk;
}

describe("sanitizeImage", () => {
  it("removes PNG EXIF and text chunks while preserving image chunks", () => {
    const png = Buffer.concat([pngSignature, pngChunk("IHDR", Buffer.alloc(13)), pngChunk("eXIf", Buffer.from("gps")), pngChunk("IDAT", Buffer.from([1, 2])), pngChunk("IEND")]);
    const result = sanitizeImage(png);
    expect(result.format).toBe("png");
    expect(result.bytes.includes(Buffer.from("eXIf"))).toBe(false);
    expect(result.bytes.includes(Buffer.from("IDAT"))).toBe(true);
  });

  it("removes WebP metadata and clears metadata feature bits", () => {
    const extended = Buffer.alloc(10);
    extended[0] = 0x2c;
    const body = Buffer.concat([webpChunk("VP8X", extended), webpChunk("VP8 ", Buffer.from([1, 2, 3])), webpChunk("EXIF", Buffer.from("gps"))]);
    const header = Buffer.from("RIFF\0\0\0\0WEBP", "ascii");
    header.writeUInt32LE(body.length + 4, 4);
    const result = sanitizeImage(Buffer.concat([header, body]));
    expect(result.format).toBe("webp");
    expect(result.bytes.includes(Buffer.from("EXIF"))).toBe(false);
    expect(result.bytes[20]! & 0x2c).toBe(0);
    expect(result.bytes.readUInt32LE(4)).toBe(result.bytes.length - 8);
  });

  it("rejects unknown and truncated file data", () => {
    expect(() => sanitizeImage(Buffer.from("not an image"))).toThrow("Format gambar");
    expect(() => sanitizeImage(Buffer.concat([pngSignature, Buffer.from([0, 0, 0, 4])]))).toThrow();
  });
});
