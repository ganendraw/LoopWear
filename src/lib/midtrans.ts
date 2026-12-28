import "server-only";

import { z } from "zod";
import { getEnvironment } from "@/lib/env";

const snapResponseSchema = z.object({ token: z.string().min(1), redirect_url: z.string().url() });

export class MidtransError extends Error {
  constructor(message: string) { super(message); this.name = "MidtransError"; }
}

function wibTimestamp(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")} ${value("hour")}:${value("minute")}:${value("second")} +0700`;
}

export async function requestSnapRedirect(input: {
  providerOrderId: string;
  amount: number;
  expiresAt: Date;
  bookingCode: string;
  itemTitle: string;
  rentFee: number;
  deposit: number;
  shippingFee: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}): Promise<{ token: string; redirectUrl: string }> {
  const env = getEnvironment();
  if (!env.MIDTRANS_SERVER_KEY || !env.MIDTRANS_CLIENT_KEY || !env.MIDTRANS_SIGNATURE_KEY) {
    throw new MidtransError("Midtrans belum dikonfigurasi. Tambahkan server key, client key, dan signature secret ke .env.");
  }
  const appUrl = env.NEXT_PUBLIC_APP_URL || env.BETTER_AUTH_URL;
  if (!appUrl) throw new MidtransError("NEXT_PUBLIC_APP_URL perlu diisi untuk callback pembayaran.");
  const remainingMinutes = Math.floor((input.expiresAt.getTime() - Date.now()) / 60_000);
  if (remainingMinutes < 5) throw new MidtransError("Batas pembayaran hampir habis. Ajukan booking baru agar waktu pembayaran cukup.");
  const production = env.MIDTRANS_IS_PRODUCTION === "true";
  const baseUrl = production ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";
  const itemDetails = [
    { id: input.bookingCode, price: input.rentFee, quantity: 1, name: `Sewa: ${input.itemTitle}`.slice(0, 50) },
    ...(input.deposit > 0 ? [{ id: `${input.bookingCode}-deposit`, price: input.deposit, quantity: 1, name: "Deposit pakaian" }] : []),
    ...(input.shippingFee > 0 ? [{ id: `${input.bookingCode}-shipping`, price: input.shippingFee, quantity: 1, name: "Ongkir" }] : []),
  ];
  const response = await fetch(`${baseUrl}/snap/v1/transactions`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString("base64")}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      transaction_details: { order_id: input.providerOrderId, gross_amount: input.amount },
      item_details: itemDetails,
      customer_details: { first_name: input.customerName.slice(0, 50), email: input.customerEmail, phone: input.customerPhone },
      expiry: { start_time: wibTimestamp(new Date()), unit: "minute", duration: remainingMinutes },
      callbacks: {
        finish: `${appUrl}/orders/${encodeURIComponent(input.bookingCode)}`,
        error: `${appUrl}/checkout/${encodeURIComponent(input.bookingCode)}?payment=error`,
        unfinish: `${appUrl}/checkout/${encodeURIComponent(input.bookingCode)}?payment=unfinished`,
      },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  let payload: unknown;
  try { payload = await response.json(); } catch { throw new MidtransError("Midtrans mengembalikan respons yang tidak terbaca."); }
  const parsed = snapResponseSchema.safeParse(payload);
  if (!response.ok || !parsed.success) throw new MidtransError("Midtrans gagal membuat halaman pembayaran. Periksa key dan status akun sandbox.");
  return { token: parsed.data.token, redirectUrl: parsed.data.redirect_url };
}
