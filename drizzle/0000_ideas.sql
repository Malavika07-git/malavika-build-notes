CREATE TABLE ideas (
 id TEXT PRIMARY KEY NOT NULL,
 title TEXT NOT NULL,
 body TEXT NOT NULL,
 country TEXT NOT NULL,
 region TEXT NOT NULL,
 created INTEGER NOT NULL,
 removal_hash TEXT NOT NULL,
 fingerprint TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX ideas_recent ON ideas (created DESC);
--> statement-breakpoint
CREATE INDEX ideas_location ON ideas (country, region);
--> statement-breakpoint
CREATE INDEX ideas_fingerprint ON ideas (fingerprint, created);
