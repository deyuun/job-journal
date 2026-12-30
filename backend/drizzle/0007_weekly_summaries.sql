CREATE TABLE "weekly_summaries" (
	"user_id" text PRIMARY KEY NOT NULL,
	"facts" text NOT NULL,
	"summary" text NOT NULL,
	"written_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "weekly_summaries" ADD CONSTRAINT "weekly_summaries_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;