import { describe, expect, it } from "vitest";
import { createMidtransSignature, parseMidtransAmount, verifyMidtransSignature } from "@/lib/midtrans-signature";

describe("Midtrans notification signatures", () => {
  it("validates a SHA-512 signature and rejects a changed amount", () => {
    const signature = createMidtransSignature("LW-ORDER-P1", "200", "450000.00", "test-secret-fixture");
    expect(verifyMidtransSignature({ orderId: "LW-ORDER-P1", statusCode: "200", grossAmount: "450000.00", signature, signatureSecret: "test-secret-fixture" })).toBe(true);
    expect(verifyMidtransSignature({ orderId: "LW-ORDER-P1", statusCode: "200", grossAmount: "450001.00", signature, signatureSecret: "test-secret-fixture" })).toBe(false);
  });

  it("accepts only whole-Rupiah amounts", () => {
    expect(parseMidtransAmount("450000.00")).toBe(450000);
    expect(parseMidtransAmount("450000")).toBe(450000);
    expect(parseMidtransAmount("450000.01")).toBeNull();
    expect(parseMidtransAmount("4.5e5")).toBeNull();
  });
});
