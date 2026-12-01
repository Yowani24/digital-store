CREATE TYPE "ProductType" AS ENUM ('DIGITAL', 'PHYSICAL');
CREATE TYPE "FulfillmentMethod" AS ENUM ('DIGITAL', 'SHIPPING', 'PICKUP');

ALTER TABLE "Product"
  ALTER COLUMN "filePath" DROP NOT NULL,
  ADD COLUMN "productType" "ProductType" NOT NULL DEFAULT 'DIGITAL',
  ADD COLUMN "stock" INTEGER,
  ADD COLUMN "shippingAvailable" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "pickupAvailable" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "shippingFeeCents" INTEGER,
  ADD COLUMN "pickupInstructions" TEXT;

ALTER TABLE "Product"
  ADD CONSTRAINT "Product_stock_nonnegative" CHECK ("stock" IS NULL OR "stock" >= 0),
  ADD CONSTRAINT "Product_shipping_fee_nonnegative" CHECK ("shippingFeeCents" IS NULL OR "shippingFeeCents" >= 0),
  ADD CONSTRAINT "Product_fulfillment_fields_valid" CHECK (
    ("productType" = 'DIGITAL' AND "filePath" IS NOT NULL)
    OR (
      "productType" = 'PHYSICAL'
      AND "filePath" IS NULL
      AND "stock" IS NOT NULL
      AND ("shippingAvailable" OR "pickupAvailable")
      AND (NOT "shippingAvailable" OR "shippingFeeCents" IS NOT NULL)
      AND (
        NOT "pickupAvailable"
        OR NULLIF(BTRIM("pickupInstructions"), '') IS NOT NULL
      )
    )
  );

ALTER TABLE "Order"
  ADD COLUMN "fulfillmentMethod" "FulfillmentMethod" NOT NULL DEFAULT 'DIGITAL',
  ADD COLUMN "shippingAddress" JSONB,
  ADD COLUMN "stockReserved" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "stockReservedUntil" TIMESTAMP(3);

ALTER TABLE "Order"
  ADD CONSTRAINT "Order_shipping_address_required" CHECK (
    "fulfillmentMethod" <> 'SHIPPING' OR "shippingAddress" IS NOT NULL
  );
