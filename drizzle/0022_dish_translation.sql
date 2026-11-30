CREATE TABLE "dish_translation" (
	"source_hash" varchar(64) NOT NULL,
	"locale" varchar(8) NOT NULL,
	"kind" varchar(8) NOT NULL,
	"name" varchar(255) NOT NULL,
	"subtitle" varchar(255) DEFAULT '' NOT NULL,
	"model" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dish_translation_source_hash_locale_pk" PRIMARY KEY("source_hash","locale")
);
