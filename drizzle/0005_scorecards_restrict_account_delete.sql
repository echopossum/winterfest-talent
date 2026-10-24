ALTER TABLE "scorecards" DROP CONSTRAINT "scorecards_judge_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "scorecards" DROP CONSTRAINT "scorecards_entered_by_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "scorecards" ADD CONSTRAINT "scorecards_judge_id_user_id_fk" FOREIGN KEY ("judge_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scorecards" ADD CONSTRAINT "scorecards_entered_by_id_user_id_fk" FOREIGN KEY ("entered_by_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;