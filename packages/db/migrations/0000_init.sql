CREATE TABLE `hits` (
	`site` text NOT NULL,
	`ts` integer NOT NULL,
	`visitor` text NOT NULL,
	`path` text NOT NULL,
	`source` text NOT NULL,
	`country` text NOT NULL,
	`browser` text NOT NULL,
	`device` text NOT NULL,
	PRIMARY KEY(`site`, `ts`, `visitor`)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE `salts` (
	`day` integer PRIMARY KEY NOT NULL,
	`salt` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sites` (
	`host` text PRIMARY KEY NOT NULL
);
