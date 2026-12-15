CREATE TABLE scores (
  run_id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score > 0),
  wave INTEGER NOT NULL CHECK (wave > 0),
  submitted_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX scores_ranking ON scores (score DESC, wave DESC, submitted_at, run_id);
