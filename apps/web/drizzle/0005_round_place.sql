CREATE TABLE "round_place" (
	"user_id" text NOT NULL,
	"language" text NOT NULL,
	"unit_id" text NOT NULL,
	"round_id" text NOT NULL,
	"screen" text,
	"position" integer NOT NULL,
	"seen_at" timestamp with time zone NOT NULL,
	"tab" text NOT NULL,
	"seq" integer NOT NULL,
	"cards" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "round_place_user_id_language_unit_id_round_id_pk" PRIMARY KEY("user_id","language","unit_id","round_id")
);
--> statement-breakpoint
ALTER TABLE "round_place" ADD CONSTRAINT "round_place_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;