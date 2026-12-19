ALTER TABLE "store_settings" ADD COLUMN "youtube" TEXT;

UPDATE "store_settings"
SET "facebook" = 'zaadng',
    "instagram" = 'zaad.ng',
    "tiktok" = 'zaadng',
    "youtube" = 'zaadng',
    "x" = 'zaadng',
    "email" = 'zaadng@gmail.com';
