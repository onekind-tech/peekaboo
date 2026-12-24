CREATE TABLE `snapshots` (
	`site` text NOT NULL,
	`range` text NOT NULL,
	`body` text,
	`fresh_until` integer NOT NULL,
	PRIMARY KEY(`site`, `range`)
);
