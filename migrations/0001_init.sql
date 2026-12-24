-- WITHOUT ROWID: the primary key is the table, so each hit costs one row write, not two.
CREATE TABLE hits (
  site TEXT NOT NULL,
  ts INTEGER NOT NULL,
  visitor TEXT NOT NULL,
  path TEXT NOT NULL,
  source TEXT NOT NULL,
  country TEXT NOT NULL,
  browser TEXT NOT NULL,
  device TEXT NOT NULL,
  PRIMARY KEY (site, ts, visitor)
) WITHOUT ROWID;

CREATE TABLE salts (day INTEGER PRIMARY KEY, salt TEXT NOT NULL);
