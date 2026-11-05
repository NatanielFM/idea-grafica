CREATE TABLE `daily_stats` (
	`day` text NOT NULL,
	`product_id` text NOT NULL,
	`orders` integer DEFAULT 0 NOT NULL,
	`inquiries` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `product_id`)
);
