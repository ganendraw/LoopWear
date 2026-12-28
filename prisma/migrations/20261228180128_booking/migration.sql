-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('REQUESTED', 'APPROVED', 'PAID', 'HANDED_OVER', 'RETURNED', 'COMPLETED', 'REJECTED', 'EXPIRED', 'CANCELLED', 'OVERDUE', 'DISPUTED');

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "renterId" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'REQUESTED',
    "deliveryMethod" TEXT NOT NULL,
    "pricePerDaySnapshot" INTEGER NOT NULL,
    "rentFee" INTEGER NOT NULL,
    "deposit" INTEGER NOT NULL,
    "shippingFee" INTEGER NOT NULL DEFAULT 0,
    "commissionRate" INTEGER NOT NULL,
    "commission" INTEGER NOT NULL,
    "ownerAmount" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Booking_code_key" ON "Booking"("code");

-- CreateIndex
CREATE INDEX "Booking_renterId_status_createdAt_idx" ON "Booking"("renterId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Booking_itemId_status_startDate_endDate_idx" ON "Booking"("itemId", "status", "startDate", "endDate");

-- CreateIndex
CREATE INDEX "Booking_status_expiresAt_idx" ON "Booking"("status", "expiresAt");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_renterId_fkey" FOREIGN KEY ("renterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Prevent concurrent active bookings for the same item at the database level.
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_item_active_dates_excl"
EXCLUDE USING gist (
    "itemId" WITH =,
    tsrange("startDate", "endDate" + INTERVAL '1 day', '[)') WITH &&
)
WHERE ("status" IN ('REQUESTED', 'APPROVED', 'PAID', 'HANDED_OVER', 'RETURNED', 'OVERDUE', 'DISPUTED'));
