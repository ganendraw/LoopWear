import { describe, expect, it } from "vitest";
import { themeTokensSchema, validateContentData } from "@/lib/cms-validation";
import { validateGlb } from "@/lib/glb-validation";

describe("CMS input schemas", () => {
  it("accepts valid landing sections and rejects markup fields outside the schema limits", () => {
    expect(validateContentData("faq", { question: "Bagaimana menyewa?", answer: "Pilih pakaian dan tunggu konfirmasi." }).success).toBe(true);
    expect(validateContentData("faq", { question: "", answer: "" }).success).toBe(false);
  });

  it("only accepts hex colors and approved fonts", () => {
    expect(themeTokensSchema.safeParse({ accent: "#4579F5", ink: "#27252C", paper: "#F3F1EB", line: "#D8D4CA", displayFont: "Space Grotesk", bodyFont: "Manrope", radius: "sm", mode: "light" }).success).toBe(true);
    expect(themeTokensSchema.safeParse({ accent: "red", ink: "#27252C", paper: "#F3F1EB", line: "#D8D4CA", displayFont: "url(javascript:alert(1))", bodyFont: "Manrope", radius: "sm", mode: "light" }).success).toBe(false);
  });
});

describe("GLB file validation", () => {
  it("accepts only GLB v2 with a matching declared byte length", () => {
    const bytes = new Uint8Array(20);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, 0x46546c67, true);
    view.setUint32(4, 2, true);
    view.setUint32(8, bytes.byteLength, true);
    expect(validateGlb(bytes)).toBe(true);
    view.setUint32(8, bytes.byteLength + 1, true);
    expect(validateGlb(bytes)).toBe(false);
  });
});
