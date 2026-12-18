-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN "notify" JSONB;

-- CreateTable
CREATE TABLE "complaint" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "topic" TEXT NOT NULL,
    "ref_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "unread" BOOLEAN NOT NULL DEFAULT true,
    "source" TEXT NOT NULL DEFAULT 'web',
    "last_inbound_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaint_message" (
    "id" TEXT NOT NULL,
    "complaint_id" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "via" TEXT NOT NULL,
    "by_name" TEXT,
    "wa_id" TEXT,
    "wa_status" TEXT,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whatsapp_log" (
    "id" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "ref_id" TEXT,
    "status" TEXT NOT NULL,
    "error" TEXT,
    "wa_id" TEXT,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "whatsapp_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "complaint_status_idx" ON "complaint"("status", "last_at");

-- CreateIndex
CREATE INDEX "complaint_phone_idx" ON "complaint"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "complaint_message_wa_id_unique" ON "complaint_message"("wa_id");

-- CreateIndex
CREATE INDEX "complaint_message_idx" ON "complaint_message"("complaint_id", "at");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_log_wa_id_unique" ON "whatsapp_log"("wa_id");

-- CreateIndex
CREATE INDEX "whatsapp_log_ref_idx" ON "whatsapp_log"("ref_id");

-- AddForeignKey
ALTER TABLE "complaint" ADD CONSTRAINT "complaint_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_message" ADD CONSTRAINT "complaint_message_complaint_id_fk" FOREIGN KEY ("complaint_id") REFERENCES "complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;
