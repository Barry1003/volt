CREATE TABLE "listing" (
	"slug" text PRIMARY KEY NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"by_user_id" text
);
--> statement-breakpoint
CREATE TABLE "unit" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"serial" text NOT NULL,
	"color" text NOT NULL,
	"storage" text NOT NULL,
	"grade" text NOT NULL,
	"battery" integer,
	"cost" integer,
	"notes" text,
	"checks" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'in_lab' NOT NULL,
	"order_id" text,
	"checked_at" timestamp,
	"checked_by_user_id" text,
	"added_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "unit_serial_unique" UNIQUE("serial")
);
--> statement-breakpoint
ALTER TABLE "listing" ADD CONSTRAINT "listing_by_user_id_user_id_fk" FOREIGN KEY ("by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit" ADD CONSTRAINT "unit_order_id_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."order"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit" ADD CONSTRAINT "unit_checked_by_user_id_user_id_fk" FOREIGN KEY ("checked_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "unit_stock_idx" ON "unit" USING btree ("slug","status");--> statement-breakpoint
CREATE INDEX "unit_order_idx" ON "unit" USING btree ("order_id");