import { describe, expect, it } from "vitest";
import { themeTokensSchema, validateContentData } from "@/lib/cms-validation";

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
