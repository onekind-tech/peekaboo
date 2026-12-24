CREATE TABLE `daily` (
	`site` text NOT NULL,
	`dim` text NOT NULL,
	`day` integer NOT NULL,
	`name` text NOT NULL,
	`country` text NOT NULL,
	`views` integer NOT NULL,
	`visitors` integer NOT NULL,
	`visits` integer NOT NULL,
	`bounces` integer NOT NULL,
	`visit_ms` integer NOT NULL,
	PRIMARY KEY(`site`, `dim`, `day`, `name`, `country`)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY DEFAULT 1 NOT NULL,
	`timezone` text NOT NULL
);
--> statement-breakpoint
DELETE FROM `snapshots`;
