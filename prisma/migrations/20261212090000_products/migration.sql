-- Products added in the console, and several photos per product (every side of it) in place of one.

ALTER TABLE "listing" ADD COLUMN "photos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
UPDATE "listing" SET "photos" = ARRAY["photo"] WHERE "photo" IS NOT NULL;
ALTER TABLE "listing" DROP COLUMN "photo";

CREATE TABLE "product" (
    "slug" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "condition" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "old" INTEGER,
    "good_off" INTEGER NOT NULL DEFAULT 0,
    "storages" JSONB NOT NULL,
    "colors" JSONB NOT NULL,
    "specs" JSONB NOT NULL DEFAULT '[]',
    "box" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "by_user_id" TEXT,

    CONSTRAINT "product_pkey" PRIMARY KEY ("slug")
);

ALTER TABLE "product" ADD CONSTRAINT "product_by_user_id_user_id_fk" FOREIGN KEY ("by_user_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
