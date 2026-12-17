-- Paystack payment fields on orders
ALTER TABLE "order" ADD COLUMN "payment_ref" TEXT;
ALTER TABLE "order" ADD COLUMN "payment_verified" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "order" ADD COLUMN "paid_at" TIMESTAMP(3);
