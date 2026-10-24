CREATE TABLE "category" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "category_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"maximum" integer NOT NULL,
	"bonus" boolean DEFAULT false NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
-- Seed last year's Categories so a fresh deployment needs no setup.
INSERT INTO "category" ("name", "maximum", "bonus", "position") VALUES
	('Originality/Creativity', 10, false, 1),
	('Entertainment Value', 10, false, 2),
	('Audience Appeal', 10, false, 3),
	('Skill Level', 10, false, 4),
	('Aesthetic Appeal', 10, false, 5),
	('Judge''s Choice', 5, true, 6);
