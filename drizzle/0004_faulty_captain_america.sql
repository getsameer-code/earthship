ALTER TABLE "pledges" ADD COLUMN "project_id" uuid;--> statement-breakpoint
ALTER TABLE "pledges" ADD COLUMN "project_name" text;--> statement-breakpoint
ALTER TABLE "pledges" ADD CONSTRAINT "pledges_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;