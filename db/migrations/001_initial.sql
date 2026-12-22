PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS decisions (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
  current_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS decision_versions (
  id TEXT PRIMARY KEY,
  decision_id TEXT NOT NULL REFERENCES decisions(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  title TEXT NOT NULL,
  context TEXT NOT NULL,
  chosen_decision TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  owner_email TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (decision_id, version)
);

CREATE TABLE IF NOT EXISTS assumptions (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES decision_versions(id) ON DELETE CASCADE,
  statement TEXT NOT NULL,
  confidence TEXT NOT NULL DEFAULT 'medium' CHECK (confidence IN ('low', 'medium', 'high')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS alternatives (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES decision_versions(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  rationale TEXT NOT NULL,
  selected INTEGER NOT NULL DEFAULT 0 CHECK (selected IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES decision_versions(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  url TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_decisions_updated_at ON decisions(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_versions_decision_id ON decision_versions(decision_id, version DESC);
