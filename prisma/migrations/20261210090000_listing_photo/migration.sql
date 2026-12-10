-- A product photo uploaded in the console (an object key in Neon object storage). Null: the photo in lib/data.ts.
ALTER TABLE "listing" ADD COLUMN "photo" TEXT;
