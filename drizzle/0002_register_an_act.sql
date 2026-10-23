CREATE TYPE "public"."act_status" AS ENUM('registered', 'checked_in', 'performed', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."unit_type" AS ENUM('Post', 'Crew', 'Ship', 'Troop', 'Other');--> statement-breakpoint
CREATE SEQUENCE "public"."stage_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "acts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text,
	"stage_number" integer DEFAULT nextval('stage_number_seq') NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"unit_type" "unit_type" NOT NULL,
	"unit_number" text,
	"council" text NOT NULL,
	"description" text,
	"status" "act_status" DEFAULT 'registered' NOT NULL,
	"checked_in_at" timestamp,
	"queued_at" timestamp,
	"performed_at" timestamp,
	"withdrawn_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "acts_stage_number_unique" UNIQUE("stage_number")
);
--> statement-breakpoint
CREATE TABLE "performers" (
	"act_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	CONSTRAINT "performers_act_id_position_pk" PRIMARY KEY("act_id","position")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"registration_open" boolean DEFAULT false NOT NULL,
	CONSTRAINT "settings_single_row" CHECK ("settings"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "acts" ADD CONSTRAINT "acts_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "performers" ADD CONSTRAINT "performers_act_id_acts_id_fk" FOREIGN KEY ("act_id") REFERENCES "public"."acts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "acts_one_active_per_owner" ON "acts" USING btree ("owner_id") WHERE "acts"."status" <> 'withdrawn';--> statement-breakpoint
-- Custom: seed the single settings row, with Registration Open off on a fresh deployment.
INSERT INTO "settings" ("id") VALUES (1) ON CONFLICT DO NOTHING;