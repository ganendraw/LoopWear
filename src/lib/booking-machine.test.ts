import { describe, expect, it } from "vitest";
import { calculateBookingAmounts, InvalidBookingTransition, rentalDayCount, transitionBooking } from "@/lib/booking-machine";

describe("booking state machine", () => {
  it("allows the request, approval, and payment path in order", () => {
    expect(transitionBooking("REQUESTED", "OWNER_APPROVE")).toBe("APPROVED");
    expect(transitionBooking("APPROVED", "PAYMENT_CONFIRMED")).toBe("PAID");
    expect(transitionBooking("PAID", "HAND_OVER")).toBe("HANDED_OVER");
  });

  it("rejects out-of-order transitions", () => {
    expect(() => transitionBooking("REQUESTED", "PAYMENT_CONFIRMED")).toThrow(InvalidBookingTransition);
    expect(() => transitionBooking("COMPLETED", "RENTER_CANCEL")).toThrow(InvalidBookingTransition);
  });

  it("counts inclusive Jakarta calendar days and snapshots integer money", () => {
    expect(rentalDayCount(new Date("2027-01-02T00:00:00Z"), new Date("2027-01-04T00:00:00Z"))).toBe(3);
    expect(calculateBookingAmounts({ pricePerDay: 75_000, deposit: 200_000, shippingFee: 25_000, commissionRate: 15, dayCount: 3 })).toEqual({
      rentFee: 225_000,
      deposit: 200_000,
      shippingFee: 25_000,
      commissionRate: 15,
      commission: 33_750,
      ownerAmount: 191_250,
      total: 450_000,
    });
  });
});
