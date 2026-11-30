ALTER TABLE "feedback" ADD COLUMN "locale" varchar(8);--> statement-breakpoint
ALTER TABLE "comment_report" ADD COLUMN "locale" varchar(8);--> statement-breakpoint
ALTER TABLE "meal_rating" ADD COLUMN "comment_locale" varchar(8);