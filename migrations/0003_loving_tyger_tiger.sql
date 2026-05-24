CREATE TYPE "public"."task_priority" AS ENUM('high', 'normal');--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "priority" "task_priority" DEFAULT 'normal' NOT NULL;