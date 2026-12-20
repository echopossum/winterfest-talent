CREATE TABLE "sign_in_lock" (
	"email" text PRIMARY KEY NOT NULL,
	"failure_count" integer NOT NULL,
	"window_started_at" timestamp NOT NULL,
	"locked_until" timestamp
);
