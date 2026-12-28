import { createHash, timingSafeEqual } from "node:crypto";

export function createMidtransSignature(orderId: string, statusCode: string, grossAmount: string, signatureSecret: string): string {
  return createHash("sha512").update(`${orderId}${statusCode}${grossAmount}${signatureSecret}`).digest("hex");
}

export function verifyMidtransSignature(input: { orderId: string; statusCode: string; grossAmount: string; signature: string; signatureSecret: string }): boolean {
  if (!/^[0-9a-f]{128}$/i.test(input.signature)) return false;
  const expected = Buffer.from(createMidtransSignature(input.orderId, input.statusCode, input.grossAmount, input.signatureSecret), "hex");
  const received = Buffer.from(input.signature, "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function parseMidtransAmount(value: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) return null;
  const fraction = (match[2] ?? "").padEnd(2, "0");
  if (fraction !== "" && Number(fraction) !== 0) return null;
  const amount = Number(match[1]);
  return Number.isSafeInteger(amount) ? amount : null;
}
