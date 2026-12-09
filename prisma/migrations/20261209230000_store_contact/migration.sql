-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "address" TEXT,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "facebook" TEXT,
ADD COLUMN     "instagram" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "tiktok" TEXT,
ADD COLUMN     "whatsapp" TEXT,
ADD COLUMN     "x" TEXT,
ALTER COLUMN "standard_fee" SET DEFAULT 3500,
ALTER COLUMN "express_fee" SET DEFAULT 5000,
ALTER COLUMN "free_delivery_from" SET DEFAULT 500000;

