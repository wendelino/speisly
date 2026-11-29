CREATE TYPE "public"."report_reason" AS ENUM('illegal', 'hate', 'personal', 'spam', 'other');--> statement-breakpoint
CREATE TABLE "comment_report" (
	"id" varchar(32) PRIMARY KEY NOT NULL,
	"rating_id" varchar(32) NOT NULL,
	"reason" "report_reason" NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "comment_report" ADD CONSTRAINT "comment_report_rating_id_meal_rating_id_fk" FOREIGN KEY ("rating_id") REFERENCES "public"."meal_rating"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comment_report_rating_id_idx" ON "comment_report" USING btree ("rating_id");--> statement-breakpoint
CREATE INDEX "comment_report_open_idx" ON "comment_report" USING btree ("resolved_at");