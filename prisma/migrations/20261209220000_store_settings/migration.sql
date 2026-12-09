-- CreateTable
CREATE TABLE "store_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "standard_fee" INTEGER NOT NULL,
    "express_fee" INTEGER NOT NULL,
    "free_delivery_from" INTEGER NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "by_user_id" TEXT,

    CONSTRAINT "store_settings_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "store_settings" ADD CONSTRAINT "store_settings_by_user_id_user_id_fk" FOREIGN KEY ("by_user_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

