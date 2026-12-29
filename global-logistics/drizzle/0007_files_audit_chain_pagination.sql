CREATE TABLE files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  section TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  branch TEXT NOT NULL DEFAULT '',
  owner TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX audit_log_prev_hash_unique ON audit_log (prev_hash);
--> statement-breakpoint
CREATE INDEX records_scope_idx ON records (company, branch, section, archived);
--> statement-breakpoint
CREATE INDEX records_section_sort_idx ON records (section, sort, id);
