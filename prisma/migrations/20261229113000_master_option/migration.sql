CREATE TABLE "MasterOption" (
    "id" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MasterOption_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MasterOption_group_value_key" ON "MasterOption"("group", "value");
CREATE INDEX "MasterOption_group_active_order_idx" ON "MasterOption"("group", "active", "order");
