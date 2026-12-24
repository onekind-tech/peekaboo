CREATE TABLE `events` (
	`site` text NOT NULL,
	`ts` integer NOT NULL,
	`visitor` text NOT NULL,
	`name` text NOT NULL,
	`props` text NOT NULL,
	PRIMARY KEY(`site`, `ts`, `visitor`, `name`)
) WITHOUT ROWID;
