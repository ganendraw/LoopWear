"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { PaymentError, createOrReuseSnapPayment } from "@/lib/payment-service";

export async function createSnapPaymentAction(bookingCode: string, formData: FormData): Promise<void> {
  const session = await requireRole("RENTER");
  if (!session.user.emailVerified) redirect("/verify-email");
  const parsed = z.object({
    recipientPhone: z.string().trim().regex(/^\+?[0-9 ()-]{8,20}$/, "Nomor telepon tidak valid."),
    deliveryAddress: z.string().trim().max(500),
    agree: z.literal("on", { error: "Persetujuan syarat wajib dicentang." }),
  }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(`/checkout/${encodeURIComponent(bookingCode)}?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Data checkout tidak valid.")}`);
  let redirectUrl: string;
  try {
    redirectUrl = await createOrReuseSnapPayment({ bookingCode, renterId: session.user.id, recipientPhone: parsed.data.recipientPhone, deliveryAddress: parsed.data.deliveryAddress });
  } catch (error) {
    const message = error instanceof PaymentError ? error.message : "Pembayaran belum dapat dibuat. Coba lagi.";
    redirect(`/checkout/${encodeURIComponent(bookingCode)}?error=${encodeURIComponent(message)}`);
  }
  redirect(redirectUrl);
}
