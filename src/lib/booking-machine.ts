import type { BookingStatus } from "@/generated/prisma/client";

export type BookingEvent =
  | "OWNER_APPROVE"
  | "OWNER_REJECT"
  | "RENTER_CANCEL"
  | "EXPIRE"
  | "PAYMENT_CONFIRMED"
  | "HAND_OVER"
  | "RETURN"
  | "MARK_OVERDUE"
  | "OPEN_DISPUTE"
  | "COMPLETE"
  | "RESOLVE_COMPLETED"
  | "RESOLVE_CANCELLED";

const transitions: Partial<Record<BookingStatus, Partial<Record<BookingEvent, BookingStatus>>>> = {
  REQUESTED: { OWNER_APPROVE: "APPROVED", OWNER_REJECT: "REJECTED", RENTER_CANCEL: "CANCELLED", EXPIRE: "EXPIRED" },
  APPROVED: { PAYMENT_CONFIRMED: "PAID", RENTER_CANCEL: "CANCELLED", EXPIRE: "EXPIRED" },
  PAID: { HAND_OVER: "HANDED_OVER", RENTER_CANCEL: "CANCELLED", OPEN_DISPUTE: "DISPUTED" },
  HANDED_OVER: { RETURN: "RETURNED", MARK_OVERDUE: "OVERDUE", OPEN_DISPUTE: "DISPUTED" },
  RETURNED: { COMPLETE: "COMPLETED", OPEN_DISPUTE: "DISPUTED" },
  OVERDUE: { RETURN: "RETURNED", OPEN_DISPUTE: "DISPUTED" },
  DISPUTED: { RESOLVE_COMPLETED: "COMPLETED", RESOLVE_CANCELLED: "CANCELLED" },
};

export class InvalidBookingTransition extends Error {
  constructor(status: BookingStatus, event: BookingEvent) {
    super(`Transition ${event} tidak valid dari status ${status}.`);
    this.name = "InvalidBookingTransition";
  }
}

export function transitionBooking(status: BookingStatus, event: BookingEvent): BookingStatus {
  const next = transitions[status]?.[event];
  if (!next) throw new InvalidBookingTransition(status, event);
  return next;
}

export function rentalDayCount(startDate: Date, endDate: Date): number {
  return Math.floor((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1;
}

export function calculateBookingAmounts(input: { pricePerDay: number; deposit: number; shippingFee: number; commissionRate: number; dayCount: number }) {
  const rentFee = input.pricePerDay * input.dayCount;
  const commission = Math.round((rentFee * input.commissionRate) / 100);
  return {
    rentFee,
    deposit: input.deposit,
    shippingFee: input.shippingFee,
    commissionRate: input.commissionRate,
    commission,
    ownerAmount: rentFee - commission,
    total: rentFee + input.deposit + input.shippingFee,
  };
}
