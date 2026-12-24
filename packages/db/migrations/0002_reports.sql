CREATE TABLE `goals` (
	`site` text NOT NULL,
	`name` text NOT NULL,
	PRIMARY KEY(`site`, `name`)
);
--> statement-breakpoint
ALTER TABLE `hits` ADD `referrer` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `hits` ADD `utm_source` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `hits` ADD `utm_medium` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `hits` ADD `utm_campaign` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `hits` ADD `utm_term` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `hits` ADD `utm_content` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `hits` ADD `region` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `hits` ADD `city` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `hits` ADD `os` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `sites` ADD `public_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `sites_public_id_unique` ON `sites` (`public_id`);