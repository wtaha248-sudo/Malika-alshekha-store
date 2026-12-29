import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const records = sqliteTable("records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  section: text("section").notNull(),
  code: text("code").notNull().default(""),
  title: text("title").notNull().default(""),
  status: text("status").notNull().default(""),
  fields: text("fields").notNull().default("{}"),
  archived: integer("archived").notNull().default(0),
  sort: integer("sort").notNull().default(0),
  company: text("company").notNull().default(""),
  branch: text("branch").notNull().default(""),
  owner: text("owner").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const appUsers = sqliteTable("app_users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("viewer"),
  company: text("company").notNull().default("*"),
  branch: text("branch").notNull().default("*"),
  active: integer("active").notNull().default(1),
  failedCount: integer("failed_count").notNull().default(0),
  lockedUntil: integer("locked_until").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tokenHash: text("token_hash").notNull().unique(),
  userId: integer("user_id").notNull(),
  expiresAt: integer("expires_at").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Append-only: no action updates or deletes rows here; hash-chained.
// UNIQUE(prev_hash) makes chain forks impossible under concurrency (H-01):
// two writers racing on the same head cannot both commit; the loser retries
// its whole atomic batch against the new head.
export const auditLog = sqliteTable("audit_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  time: text("time").notNull(),
  username: text("username").notNull(),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  details: text("details").notNull().default(""),
  prevHash: text("prev_hash").notNull().default(""),
  hash: text("hash").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (t) => [uniqueIndex("audit_log_prev_hash_unique").on(t.prevHash)]);

// Uploaded files stored in the DB (the only durable store the platform
// exposes to actions). Content is base64 text, capped at 2 MiB binary.
// Linked to its record via records.fields.fileId = files.file_key.
export const files = sqliteTable("files", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  fileKey: text("file_key").notNull().unique(),
  name: text("name").notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  sha256: text("sha256").notNull(),
  dataBase64: text("data_base64").notNull(),
  section: text("section").notNull(),
  company: text("company").notNull().default(""),
  branch: text("branch").notNull().default(""),
  owner: text("owner").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
