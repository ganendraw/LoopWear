import "server-only";

import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  commissionRate: z.number().int().min(0).max(100),
  minimumRentalDays: z.number().int().min(1).max(90),
  lateFeeMultiplier: z.number().int().min(0).max(10),
  cleaningGapDays: z.number().int().min(0).max(30),
  ownerDecisionHours: z.number().int().min(1).max(168),
  paymentWindowMinutes: z.number().int().min(5).max(1440),
});

export type BusinessSettings = z.infer<typeof schema>;
export const defaultBusinessSettings: BusinessSettings = { commissionRate: 15, minimumRentalDays: 1, lateFeeMultiplier: 1, cleaningGapDays: 1, ownerDecisionHours: 24, paymentWindowMinutes: 120 };

export async function getBusinessSettings(): Promise<BusinessSettings> {
  const row = await prisma.appSetting.findUnique({ where: { key: "business-settings" }, select: { value: true } }).catch(() => null);
  const parsed = schema.safeParse(row?.value);
  return parsed.success ? parsed.data : defaultBusinessSettings;
}
