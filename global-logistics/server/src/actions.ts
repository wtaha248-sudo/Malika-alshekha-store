import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, count, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import * as schema from "./schema";
import { SECTIONS, seedRows, sectionById } from "./config";

/* Server-side auth, roles, company/branch isolation, append-only audit.
   No demo login: first admin is created by the Space owner only. */

export const ROLES = ["admin", "ops", "fleet", "accountant", "customs", "driver", "viewer"] as const;
export type Role = (typeof ROLES)[number];
const DEFAULT_COMPANY = "شركة جلوبال للخدمات اللوجستية";
const SESSION_MS = 12 * 60 * 60 * 1000;

const recordSchema = z.object({
  id: z.number(), section: z.string(), code: z.string(), title: z.string(),
  status: z.string(), fields: z.record(z.string(), z.string()), archived: z.boolean(),
  company: z.string(), branch: z.string(), owner: z.string(),
});
const userSchema = z.object({
  username: z.string(), role: z.string(), company: z.string(), branch: z.string(),
});
const tokenArg = z.string().min(20).max(200);

type Db = ReturnType<Ctx["db"]>;
type User = typeof schema.appUsers.$inferSelect;

function parseFields(raw: string): Record<string, string> {
  try { return JSON.parse(raw) as Record<string, string>; } catch { return {}; }
}
function toRecord(row: typeof schema.records.$inferSelect) {
  return {
    id: row.id, section: row.section, code: row.code, title: row.title,
    status: row.status, fields: parseFields(row.fields), archived: row.archived === 1,
    company: row.company || DEFAULT_COMPANY, branch: row.branch, owner: row.owner,
  };
}
function derive(section: string, fields: Record<string, string>) {
  const def = sectionById(section);
  const firstKey = def.columns[0]?.key ?? "code";
  return {
    code: fields.code ?? fields.ref ?? fields.file ?? "",
    title: fields[firstKey] ?? fields.nameAr ?? fields.name ?? "",
    status: fields.status ?? "",
  };
}

/* ---------- crypto (WebCrypto: Bun + Workers) ---------- */
const enc = new TextEncoder();
function hex(buf: ArrayBuffer | Uint8Array): string {
  return [...new Uint8Array(buf as ArrayBuffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function unhex(s: string): Uint8Array {
  return new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));
}
async function sha256(s: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}
async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt, iterations: 100000, hash: "SHA-256" }, key, 256);
  return `pbkdf2$100000$${hex(salt)}$${hex(bits)}`;
}
async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: unhex(parts[2]!), iterations: Number(parts[1]), hash: "SHA-256" }, key, 256);
  const a = hex(bits), b = parts[3]!;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function newToken(): string {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

/* H-04 content sniffing: trust magic bytes, never the claimed MIME.
   Returns the detected MIME or null when content matches nothing allowed. */
export function sniffMime(bytes: Uint8Array): string | null {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  const ascii = (from: number, s: string) =>
    [...s].every((c, i) => bytes[from + i] === c.charCodeAt(0));
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (ascii(0, "RIFF") && ascii(8, "WEBP")) return "image/webp";
  if (ascii(0, "%PDF-")) return "application/pdf";
  // ZIP container: only accepted as XLSX (OOXML spreadsheet).
  if (starts(0x50, 0x4b, 0x03, 0x04)) {
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  // OLE2 compound file: legacy XLS.
  if (starts(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1)) return "application/vnd.ms-excel";
  // Executables / other binaries are never text.
  if (starts(0x4d, 0x5a) || starts(0x7f, 0x45, 0x4c, 0x46)) return null;
  // Text (CSV/TXT): valid UTF-8, no NUL/control bytes besides tab/CR/LF.
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) return null;
    return text.includes(",") || text.includes(";") || text.includes("\t")
      ? "text/csv" : "text/plain";
  } catch { return null; }
}

/* ---------- permissions ---------- */
const FINANCE = ["expenses", "settlements", "corrections", "import-expenses", "zatca"];
const FLEET = ["routes", "pricing", "assignments", "contracts", "orders", "vehicles", "drivers",
  "carriers", "readiness", "commercial", "workshop", "inventory", "tracking", "gps-link", "petroapp",
  "my-trips", "documents", "history", "file-review"];
const REPORTS = SECTIONS.filter((s) => s.kind === "report").map((s) => s.id);
const ADMIN_ONLY = ["users", "roles", "org", "ops-settings", "site-settings", "integrations"];

export function can(role: string, section: string, op: "read" | "write" | "delete"): boolean {
  if (section === "audit-log") return op === "read" && (role === "admin" || role === "ops");
  if (role === "admin") return true;
  if (section.endsWith("-config")) return role === "ops" && op !== "delete";
  if (ADMIN_ONLY.includes(section)) return role === "ops" && op === "read" && section === "org";
  if (role === "ops") return true;
  if (role === "fleet") {
    if (FINANCE.includes(section)) return false;
    return op !== "delete" && (FLEET.includes(section) || REPORTS.includes(section) ||
      ["customers", "customs", "overview", "contact-requests", "site-pages", "media-library"].includes(section));
  }
  if (role === "accountant") {
    if (FINANCE.includes(section)) return op !== "delete";
    return op === "read" && (REPORTS.includes(section) || ["customers", "overview", "orders", "contracts"].includes(section));
  }
  if (role === "customs") {
    if (["customs", "customers", "documents"].includes(section)) return op !== "delete";
    return op === "read" && ["overview", "orders", "assignments"].includes(section);
  }
  if (role === "driver") {
    return section === "my-trips" ? op !== "delete" : op === "read" && section === "overview";
  }
  // viewer: read-only, no finance / admin sections
  return op === "read" && !FINANCE.includes(section);
}

export function inScope(user: User, company: string, branch: string, owner: string, section: string): boolean {
  if (user.role === "driver" && section === "my-trips") return owner === user.username;
  const c = company || DEFAULT_COMPANY;
  if (user.company !== "*" && user.company !== c) return false;
  // C-02: unstamped legacy records (empty branch) are visible to admin/ops
  // only — never to a branch-scoped user. Admin stamps them via
  // stampLegacyRecords to make them visible to their branch.
  if (!branch) return user.role === "admin" || user.role === "ops";
  if (user.branch !== "*" && user.branch !== branch) return false;
  return true;
}

async function requireUser(ctx: Ctx, token: string): Promise<User> {
  const db = ctx.db<typeof schema>();
  const hash = await sha256(token);
  const [sess] = await db.select().from(schema.sessions).where(eq(schema.sessions.tokenHash, hash));
  if (!sess || sess.expiresAt < Date.now()) throw new Error("انتهت الجلسة — سجل الدخول من جديد");
  const [user] = await db.select().from(schema.appUsers).where(eq(schema.appUsers.id, sess.userId));
  if (!user || user.active !== 1) throw new Error("الحساب موقوف أو غير موجود");
  return user;
}
async function startSession(db: Db, user: User) {
  const token = newToken();
  await db.insert(schema.sessions).values({
    tokenHash: await sha256(token), userId: user.id, expiresAt: Date.now() + SESSION_MS,
  });
  return { token, user: { username: user.username, role: user.role, company: user.company, branch: user.branch } };
}

/* ---------- audit (append-only, hash-chained, same batch as mutation) ---------- */
// Fixed timezone so audit timestamps never depend on the server TZ (M-04).
const auditTimeFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hour12: false,
});
function auditTime(now = new Date()): string {
  const p = Object.fromEntries(auditTimeFmt.formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour === "24" ? "00" : p.hour}:${p.minute}`;
}
export async function auditHash(prevHash: string, time: string, username: string, action: string, entity: string, details: string) {
  return sha256([prevHash, time, username, action, entity, details].join("|"));
}
async function auditValues(db: Db, username: string, action: string, entity: string, details: string) {
  const [last] = await db.select().from(schema.auditLog).orderBy(desc(schema.auditLog.id)).limit(1);
  const time = auditTime();
  const prevHash = last?.hash ?? "";
  const hash = await auditHash(prevHash, time, username, action, entity, details);
  return { time, username, action, entity, details, prevHash, hash };
}

/* H-01: run a mutation + its audit row in ONE atomic batch. UNIQUE(prev_hash)
   makes a chain fork impossible: if a concurrent writer commits first, this
   batch fails whole (mutation included) and is retried against the new head.
   `build` receives the audit insert statement and returns all statements;
   it may return null to abort cleanly (e.g. seed found data on retry). */
async function mutateWithAudit<T>(
  db: Db, username: string, action: string, entity: string, details: string,
  build: (auditInsert: ReturnType<Db["insert"]>) => Promise<unknown[] | null> | unknown[] | null,
): Promise<T | null> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 60; attempt++) {
    const audit = await auditValues(db, username, action, entity, details);
    const stmts = await build(db.insert(schema.auditLog).values(audit) as never);
    if (stmts === null) return null;
    try {
      return await db.batch(stmts as never) as T;
    } catch (e) {
      lastErr = e;
      const msg = e instanceof Error ? e.message : String(e);
      if (!/unique|prev_hash/i.test(msg)) throw e;
      // Lost the race for the chain head: jittered backoff so losers do not
      // retry in lockstep, then recompute and retry the whole batch.
      await new Promise((r) => setTimeout(r, Math.random() * Math.min(5 + attempt * 5, 60)));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("تعذّر تسجيل التدقيق بسبب التزامن — حاول مجدداً");
}

/* H-01 integrity check: recompute every hash and linkage in order. */
export async function verifyChain(db: Db) {
  const rows = await db.select().from(schema.auditLog).orderBy(asc(schema.auditLog.id));
  let prev = "";
  for (const r of rows) {
    if (r.prevHash !== prev) return { ok: false, checked: rows.length, brokenId: r.id, reason: "prev_hash لا يطابق السجل السابق" };
    const expect = await auditHash(r.prevHash, r.time, r.username, r.action, r.entity, r.details);
    if (expect !== r.hash) return { ok: false, checked: rows.length, brokenId: r.id, reason: "hash لا يطابق محتوى السجل" };
    prev = r.hash;
  }
  return { ok: true, checked: rows.length, brokenId: 0, reason: "" };
}

/* ---------- validation ---------- */
const KNOWN_KEYS = new Set<string>([
  ...SECTIONS.flatMap((s) => s.columns.map((c) => c.key)),
  "tab", "company", "branch", "customer", "contract", "route", "statement", "matrix",
  "orderPrefix", "contractPrefix", "autoAssign", "banHours", "notifyExpiry", "expiryDays",
  "smsNotify", "siteName", "tagline", "headerMenu", "footerMenu", "seoTitle", "seoDesc",
  "uploadedBy", "rows", "type", "name", "note", "hue",
  "fileId", "fileName", "fileSize", "sha256",
]);
const NUMERIC_KEYS = new Set(["amount", "total", "price", "cost", "qty", "quantity", "rows", "expiryDays", "balance", "salary"]);
const DATE_KEYS = new Set(["date", "loadAt", "docsExpiry", "licenseExpiry", "dueDate", "expiry", "lastLogin"]);

export function validateRecord(section: string, fields: Record<string, string>): void {
  const isConfig = section.endsWith("-config");
  const def = SECTIONS.find((s) => s.id === section);
  if (!def && !isConfig) throw new Error("قسم غير معروف");
  if (section === "audit-log" || section === "demo-topup-v2") throw new Error("هذا القسم للقراءة فقط");
  for (const [k, v] of Object.entries(fields)) {
    if (!KNOWN_KEYS.has(k)) throw new Error(`حقل غير معروف: ${k}`);
    if (v.length > 4000) throw new Error(`حقل ${k} طويل جداً`);
    const t = v.trim();
    if (!t || t === "—") continue;
    if (NUMERIC_KEYS.has(k)) {
      const n = Number(t.replaceAll(",", "").replace("ر.س", "").trim());
      if (!Number.isFinite(n) || n < 0) throw new Error(`حقل ${k} يجب أن يكون رقماً غير سالب`);
    }
    if (DATE_KEYS.has(k) && k !== "lastLogin") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || Number.isNaN(Date.parse(t))) throw new Error(`حقل ${k} يجب أن يكون تاريخاً صحيحاً`);
    }
    if (k === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) throw new Error("البريد الإلكتروني غير صحيح");
    if (k === "phone" && !/^[+\d][\d\s-]{7,17}$/.test(t)) throw new Error("رقم الهاتف غير صحيح");
    if (k === "tax" && !/^\d{10,15}$/.test(t.replaceAll(" ", ""))) throw new Error("الرقم الضريبي غير صحيح");
  }
  if (def && !isConfig) {
    if (def.readonly) throw new Error("هذا القسم للقراءة فقط");
    if (fields.status && def.statuses.length && !def.statuses.includes(fields.status)) {
      throw new Error("حالة غير معروفة لهذا القسم");
    }
    const first = def.columns[0]?.key;
    if (first && !(fields[first] ?? "").trim()) throw new Error("الحقل الأول مطلوب");
  }
}

function scopeStamp(user: User, fields: Record<string, string>, existing?: { company: string; branch: string; owner: string }) {
  return {
    company: user.company !== "*" ? user.company : (fields.company && fields.company !== "—" ? fields.company : existing?.company || DEFAULT_COMPANY),
    branch: user.branch !== "*" ? user.branch : (fields.branch ?? existing?.branch ?? ""),
    owner: existing?.owner || user.username,
  };
}

/* Shared read-scope conditions (role sections + company/branch/driver),
   used by listRecords pagination and dashboardStats aggregates so both
   see exactly the same data. */
function readScopeConds(me: User, section?: string) {
  const allowed = SECTIONS.map((x) => x.id)
    .filter((id) => id !== "audit-log" && can(me.role, id, "read"));
  const conds = [
    ne(schema.records.section, "demo-topup-v2"),
    ne(schema.records.section, "audit-log"),
  ];
  if (section) conds.push(eq(schema.records.section, section));
  else if (me.role !== "admin" && me.role !== "ops") conds.push(inArray(schema.records.section, allowed));
  if (me.company !== "*") {
    conds.push(or(eq(schema.records.company, me.company),
      ...(me.company === DEFAULT_COMPANY ? [eq(schema.records.company, "")] : []))!);
  }
  if (me.role === "driver") {
    conds.push(or(
      and(eq(schema.records.section, "my-trips"), eq(schema.records.owner, me.username)),
      eq(schema.records.section, "overview"),
    )!);
  } else if (me.branch !== "*") {
    conds.push(eq(schema.records.branch, me.branch));
  } else if (me.role !== "admin" && me.role !== "ops") {
    conds.push(ne(schema.records.branch, ""));
  }
  return conds;
}

export const Actions = {
  authStatus: defineAction({
    description: "Whether first-admin setup is still needed.",
    request: z.object({}),
    response: z.object({ needsSetup: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const users = await db.select({ id: schema.appUsers.id }).from(schema.appUsers).limit(1);
      return { needsSetup: users.length === 0 };
    },
  }),

  setupAdmin: defineAction({
    description: "Creates the first admin account. Space owner only, once.",
    request: z.object({ username: z.string().min(3).max(60), password: z.string().min(10).max(200) }),
    response: z.object({ token: z.string(), user: userSchema }),
    async handler(ctx, args) {
      if (!ctx.viewer?.isOwner) throw new Error("إنشاء أول حساب مدير لمالك البرنامج فقط");
      const db = ctx.db<typeof schema>();
      const existing = await db.select({ id: schema.appUsers.id }).from(schema.appUsers).limit(1);
      if (existing.length) throw new Error("تم إنشاء حساب المدير بالفعل");
      const username = args.username.trim().toLowerCase();
      const passwordHash = await hashPassword(args.password);
      const result = await mutateWithAudit(db, username, "إنشاء مدير", username, "أُنشئ أول حساب مدير",
        async (auditInsert) => {
          const again = await db.select({ id: schema.appUsers.id }).from(schema.appUsers).limit(1);
          if (again.length) return null;
          return [
            db.insert(schema.appUsers).values({
              username, passwordHash, role: "admin", company: "*", branch: "*",
            }).returning(),
            auditInsert,
          ];
        });
      if (!result) throw new Error("تم إنشاء حساب المدير بالفعل");
      const [user] = (result as unknown as [User[]])[0];
      return startSession(db, user!);
    },
  }),

  login: defineAction({
    description: "Server-side login; returns a session token (12h).",
    request: z.object({ username: z.string().min(1).max(60), password: z.string().min(1).max(200) }),
    response: z.object({ token: z.string(), user: userSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [user] = await db.select().from(schema.appUsers)
        .where(eq(schema.appUsers.username, args.username.trim().toLowerCase()));
      const fail = async () => {
        if (user) {
          const failed = user.failedCount + 1;
          await db.update(schema.appUsers).set({
            failedCount: failed, lockedUntil: failed >= 5 ? Date.now() + 15 * 60 * 1000 : user.lockedUntil,
          }).where(eq(schema.appUsers.id, user.id));
        }
        throw new Error("بيانات الدخول غير صحيحة");
      };
      if (!user || user.active !== 1) return fail();
      if (user.lockedUntil > Date.now()) throw new Error("الحساب مقفل مؤقتاً بعد محاولات فاشلة — حاول بعد 15 دقيقة");
      if (!(await verifyPassword(args.password, user.passwordHash))) return fail();
      await db.update(schema.appUsers).set({ failedCount: 0, lockedUntil: 0 })
        .where(eq(schema.appUsers.id, user.id));
      return startSession(db, user);
    },
  }),

  logout: defineAction({
    description: "Ends the server session.",
    request: z.object({ token: tokenArg }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, await sha256(args.token)));
      return { ok: true };
    },
  }),

  createUser: defineAction({
    description: "Admin creates a user with role and company/branch scope.",
    request: z.object({
      token: tokenArg, username: z.string().min(3).max(60), password: z.string().min(10).max(200),
      role: z.enum(ROLES), company: z.string().max(120).default("*"), branch: z.string().max(120).default("*"),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      if (me.role !== "admin") throw new Error("إنشاء المستخدمين لمدير النظام فقط");
      const passwordHash = await hashPassword(args.password);
      await mutateWithAudit(db, me.username, "إنشاء مستخدم", args.username, `دور: ${args.role}`,
        (auditInsert) => [
          db.insert(schema.appUsers).values({
            username: args.username.trim().toLowerCase(), passwordHash,
            role: args.role, company: args.company || "*", branch: args.branch || "*",
          }),
          auditInsert,
        ]);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  listRecords: defineAction({
    description: "Server-paginated records the signed-in user may read, within company/branch scope. Optional section filter; page is 1-based.",
    request: z.object({
      token: tokenArg,
      section: z.string().max(60).optional(),
      page: z.number().int().min(1).max(100000).default(1),
      pageSize: z.number().int().min(1).max(500).default(200),
      archived: z.boolean().optional(),
    }),
    response: z.object({
      records: z.array(recordSchema), user: userSchema,
      total: z.number(), page: z.number(), pageSize: z.number(), hasMore: z.boolean(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      const user = { username: me.username, role: me.role, company: me.company, branch: me.branch };
      const offset = (args.page - 1) * args.pageSize;

      if (args.section === "audit-log") {
        if (!can(me.role, "audit-log", "read")) throw new Error("سجل العمليات للمدير والعمليات فقط");
        const [c] = await db.select({ n: count() }).from(schema.auditLog);
        const audits = await db.select().from(schema.auditLog)
          .orderBy(desc(schema.auditLog.id)).limit(args.pageSize).offset(offset);
        const records = audits.reverse().map((a) => ({
          id: -a.id, section: "audit-log", code: "", title: a.entity, status: "",
          fields: { time: a.time, user: a.username, action: a.action, entity: a.entity, details: a.details },
          archived: false, company: DEFAULT_COMPANY, branch: "", owner: a.username,
        }));
        const total = c?.n ?? 0;
        return { records, user, total, page: args.page, pageSize: args.pageSize, hasMore: offset + records.length < total };
      }

      // Sections this role may read (config sections are ops/admin territory).
      const allowed = SECTIONS.map((s) => s.id)
        .filter((id) => id !== "audit-log" && can(me.role, id, "read"));
      if (args.section && !allowed.includes(args.section) && !args.section.endsWith("-config")) {
        return { records: [], user, total: 0, page: args.page, pageSize: args.pageSize, hasMore: false };
      }
      const conds = readScopeConds(me, args.section);
      if (args.archived !== undefined) conds.push(eq(schema.records.archived, args.archived ? 1 : 0));
      const where = and(...conds);
      const [c] = await db.select({ n: count() }).from(schema.records).where(where);
      const rows = await db.select().from(schema.records).where(where)
        .orderBy(asc(schema.records.section), asc(schema.records.sort), asc(schema.records.id))
        .limit(args.pageSize).offset(offset);
      // Belt-and-braces: re-check scope/role per row before returning.
      const records = rows
        .filter((r) => can(me.role, r.section, "read") && inScope(me, r.company, r.branch, r.owner, r.section))
        .map(toRecord);
      const total = c?.n ?? 0;
      return { records, user, total, page: args.page, pageSize: args.pageSize, hasMore: offset + rows.length < total };
    },
  }),

  dashboardStats: defineAction({
    description: "Server-side dashboard aggregates over ALL records in the user's scope (not just the loaded page): counts by section/status/archived, alert records, recent audit.",
    request: z.object({ token: tokenArg }),
    response: z.object({
      total: z.number(),
      counts: z.array(z.object({
        section: z.string(), status: z.string(), archived: z.boolean(), n: z.number(),
      })),
      alertRecords: z.array(recordSchema),
      recentAudit: z.array(recordSchema),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      const where = and(...readScopeConds(me));
      const grouped = await db.select({
        section: schema.records.section, status: schema.records.status,
        archived: schema.records.archived, n: count(),
      }).from(schema.records).where(where)
        .groupBy(schema.records.section, schema.records.status, schema.records.archived);
      const counts = grouped
        .filter((g) => can(me.role, g.section, "read"))
        .map((g) => ({ section: g.section, status: g.status, archived: g.archived === 1, n: g.n }));
      const total = counts.reduce((a, c) => a + c.n, 0);
      const alertRows = await db.select().from(schema.records).where(and(where,
        eq(schema.records.archived, 0),
        or(
          and(eq(schema.records.section, "documents"), ne(schema.records.status, "ساري")),
          and(eq(schema.records.section, "workshop"), eq(schema.records.status, "متأخر")),
          and(eq(schema.records.section, "contact-requests"), eq(schema.records.status, "جديد")),
          and(eq(schema.records.section, "inventory"), eq(schema.records.status, "نفد")),
        )!,
      )).orderBy(asc(schema.records.section), asc(schema.records.id)).limit(50);
      const alertRecords = alertRows
        .filter((r) => can(me.role, r.section, "read") && inScope(me, r.company, r.branch, r.owner, r.section))
        .map(toRecord);
      let recentAudit: ReturnType<typeof toRecord>[] = [];
      if (can(me.role, "audit-log", "read")) {
        const audits = await db.select().from(schema.auditLog)
          .orderBy(desc(schema.auditLog.id)).limit(6);
        recentAudit = audits.map((a) => ({
          id: -a.id, section: "audit-log", code: "", title: a.entity, status: "",
          fields: { time: a.time, user: a.username, action: a.action, entity: a.entity, details: a.details },
          archived: false, company: DEFAULT_COMPANY, branch: "", owner: a.username,
        }));
      }
      return { total, counts, alertRecords, recentAudit };
    },
  }),

  saveRecord: defineAction({
    description: "Creates or updates a record, enforcing role, scope and field validation.",
    request: z.object({
      token: tokenArg,
      id: z.number().int().positive().optional(),
      section: z.string().min(1).max(60),
      fields: z.record(z.string().max(60), z.string().max(4000)),
    }),
    response: z.object({ record: recordSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      if (!can(me.role, args.section, "write")) throw new Error("ليست لديك صلاحية الكتابة في هذا القسم");
      validateRecord(args.section, args.fields);
      const d = derive(args.section, args.fields);
      let existing: typeof schema.records.$inferSelect | undefined;
      if (args.id) {
        [existing] = await db.select().from(schema.records).where(eq(schema.records.id, args.id));
        if (!existing) throw new Error("لم يتم العثور على السجل");
        if (existing.section !== args.section) throw new Error("لا يمكن نقل سجل لقسم آخر");
        if (!inScope(me, existing.company, existing.branch, existing.owner, existing.section)) {
          throw new Error("السجل خارج نطاق شركتك/فرعك");
        }
      }
      const stamp = scopeStamp(me, args.fields, existing);
      const values = {
        section: args.section, code: d.code, title: d.title, status: d.status,
        fields: JSON.stringify(args.fields), ...stamp,
      };
      const result = await mutateWithAudit(db, me.username, args.id ? "تعديل" : "إنشاء",
        `${sectionById(args.section).title} ${d.code || d.title}`.trim(),
        args.id ? "حُدّث السجل" : "أُنشئ سجل جديد",
        (auditInsert) => [
          args.id
            ? db.update(schema.records).set(values).where(eq(schema.records.id, args.id)).returning()
            : db.insert(schema.records).values({ ...values, sort: Date.now() }).returning(),
          auditInsert,
        ]);
      const [rows] = result as unknown as [typeof schema.records.$inferSelect[]];
      const row = rows[0];
      if (!row) throw new Error("لم يتم العثور على السجل");
      ctx.invalidateQueries();
      return { record: toRecord(row) };
    },
  }),

  setArchived: defineAction({
    description: "Archives or restores a record within the user's scope.",
    request: z.object({ token: tokenArg, id: z.number().int().positive(), archived: z.boolean() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      const [existing] = await db.select().from(schema.records).where(eq(schema.records.id, args.id));
      if (!existing) throw new Error("لم يتم العثور على السجل");
      if (!can(me.role, existing.section, "write") || !inScope(me, existing.company, existing.branch, existing.owner, existing.section)) {
        throw new Error("ليست لديك صلاحية على هذا السجل");
      }
      await mutateWithAudit(db, me.username, args.archived ? "أرشفة" : "استعادة",
        `${sectionById(existing.section).title} ${existing.code || existing.title}`.trim(),
        args.archived ? "نُقل السجل إلى الأرشيف" : "استُعيد السجل من الأرشيف",
        (auditInsert) => [
          db.update(schema.records).set({ archived: args.archived ? 1 : 0 }).where(eq(schema.records.id, args.id)),
          auditInsert,
        ]);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteRecord: defineAction({
    description: "Permanently deletes a record (admin/ops only, audit log excluded).",
    request: z.object({ token: tokenArg, id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      const [existing] = await db.select().from(schema.records).where(eq(schema.records.id, args.id));
      if (!existing) throw new Error("لم يتم العثور على السجل");
      if (!can(me.role, existing.section, "delete") || !inScope(me, existing.company, existing.branch, existing.owner, existing.section)) {
        throw new Error("ليست لديك صلاحية حذف هذا السجل");
      }
      const linkedFileId = parseFields(existing.fields).fileId;
      await mutateWithAudit(db, me.username, "حذف",
        `${sectionById(existing.section).title} ${existing.code || existing.title}`.trim(), "حُذف السجل نهائياً",
        (auditInsert) => [
          db.delete(schema.records).where(eq(schema.records.id, args.id)),
          ...(linkedFileId ? [db.delete(schema.files).where(eq(schema.files.fileKey, linkedFileId))] : []),
          auditInsert,
        ]);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  seedDemo: defineAction({
    description: "Admin-only one-time demo seed on an EMPTY database, atomic with its audit row. Never tops up or edits existing data.",
    request: z.object({ token: tokenArg }),
    response: z.object({ seeded: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      if (me.role !== "admin") throw new Error("زرع البيانات التجريبية لمدير النظام فقط");
      const rows = seedRows().map((r, i) => {
        const d = derive(r.section, r.fields);
        return {
          section: r.section, code: d.code, title: d.title, status: d.status,
          fields: JSON.stringify(r.fields), sort: i,
          company: r.fields.company && r.fields.company !== "—" ? r.fields.company : DEFAULT_COMPANY,
          branch: r.fields.branch ?? "", owner: me.username,
        };
      });
      const result = await mutateWithAudit(db, me.username, "زرع تجريبي", "البيانات التجريبية",
        `${rows.length} سجل تجريبي على قاعدة فارغة`,
        async (auditInsert) => {
          const existing = await db.select({ id: schema.records.id }).from(schema.records).limit(1);
          if (existing.length) return null;
          const stmts: unknown[] = [];
          for (let i = 0; i < rows.length; i += 60) {
            stmts.push(db.insert(schema.records).values(rows.slice(i, i + 60)));
          }
          stmts.push(auditInsert);
          return stmts;
        });
      if (result === null) return { seeded: 0 };
      ctx.invalidateQueries();
      return { seeded: rows.length };
    },
  }),

  /* H-04: real file upload — bytes stored in DB, linked record + audit in
     the same atomic batch. 2 MiB binary cap (platform action payload). */
  uploadFile: defineAction({
    description: "Uploads a file (base64, max 2 MiB) and creates its linked record atomically.",
    request: z.object({
      token: tokenArg, section: z.string().min(1).max(60),
      name: z.string().min(1).max(200), mime: z.string().min(3).max(120),
      dataBase64: z.string().min(4).max(2_800_000),
      fields: z.record(z.string().max(60), z.string().max(4000)).default({}),
    }),
    response: z.object({ record: recordSchema, fileId: z.string(), sha256: z.string(), size: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      if (!can(me.role, args.section, "write")) throw new Error("ليست لديك صلاحية الكتابة في هذا القسم");
      const ALLOWED = new Set(["text/csv", "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain"]);
      if (!ALLOWED.has(args.mime)) throw new Error("نوع ملف غير مسموح");
      if (!/^[A-Za-z0-9+/=\s]+$/.test(args.dataBase64)) throw new Error("محتوى الملف غير صالح");
      const bytes = Uint8Array.from(atob(args.dataBase64.replace(/\s/g, "")), (c) => c.charCodeAt(0));
      if (bytes.length === 0 || bytes.length > 2 * 1024 * 1024) throw new Error("حجم الملف يجب أن يكون حتى 2 ميجا");
      // Verify actual content; claimed MIME must match detected type.
      // CSV/TXT are interchangeable text; XLS may arrive as octet-stream-ish
      // spreadsheet types, so only the spreadsheet family cross-matches.
      const detected = sniffMime(bytes);
      const textFamily = new Set(["text/csv", "text/plain"]);
      const sheetFamily = new Set(["application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]);
      const matches = detected !== null && (detected === args.mime ||
        (textFamily.has(detected) && textFamily.has(args.mime)) ||
        (sheetFamily.has(detected) && sheetFamily.has(args.mime)));
      if (!matches) throw new Error("محتوى الملف لا يطابق نوعه المعلن");
      const mime = detected;
      const digest = hex(await crypto.subtle.digest("SHA-256", bytes));
      const fileId = newToken();
      const fields = { ...args.fields, fileId, fileName: args.name, fileSize: String(bytes.length), sha256: digest };
      validateRecord(args.section, fields);
      const d = derive(args.section, fields);
      const stamp = scopeStamp(me, fields);
      const result = await mutateWithAudit(db, me.username, "رفع ملف",
        `${sectionById(args.section).title} ${args.name}`.trim(), `${bytes.length} بايت · sha256 ${digest.slice(0, 12)}…`,
        (auditInsert) => [
          db.insert(schema.records).values({
            section: args.section, code: d.code, title: d.title, status: d.status,
            fields: JSON.stringify(fields), sort: Date.now(), ...stamp,
          }).returning(),
          db.insert(schema.files).values({
            fileKey: fileId, name: args.name, mime, size: bytes.length,
            sha256: digest, dataBase64: args.dataBase64.replace(/\s/g, ""),
            section: args.section, ...stamp,
          }),
          auditInsert,
        ]);
      const [rows] = result as unknown as [typeof schema.records.$inferSelect[]];
      ctx.invalidateQueries();
      return { record: toRecord(rows[0]!), fileId, sha256: digest, size: bytes.length };
    },
  }),

  getFile: defineAction({
    description: "Downloads a stored file if the user may read its section within scope.",
    request: z.object({ token: tokenArg, fileId: z.string().min(20).max(200) }),
    response: z.object({
      name: z.string(), mime: z.string(), size: z.number(),
      sha256: z.string(), dataBase64: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      const [file] = await db.select().from(schema.files).where(eq(schema.files.fileKey, args.fileId));
      if (!file) throw new Error("الملف غير موجود");
      if (!can(me.role, file.section, "read") || !inScope(me, file.company, file.branch, file.owner, file.section)) {
        throw new Error("ليست لديك صلاحية على هذا الملف");
      }
      return { name: file.name, mime: file.mime, size: file.size, sha256: file.sha256, dataBase64: file.dataBase64 };
    },
  }),

  verifyAuditChain: defineAction({
    description: "Recomputes the audit hash chain and reports the first broken link (admin/ops).",
    request: z.object({ token: tokenArg }),
    response: z.object({ ok: z.boolean(), checked: z.number(), brokenId: z.number(), reason: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      if (me.role !== "admin" && me.role !== "ops") throw new Error("التحقق من سلسلة التدقيق للمدير والعمليات فقط");
      return verifyChain(db);
    },
  }),

  /* C-02 stamping tool: admin assigns a branch (and optionally company) to
     unstamped legacy records so their branch users can see them. Audited. */
  stampLegacyRecords: defineAction({
    description: "Admin stamps empty-branch legacy records with a branch so branch users can see them.",
    request: z.object({
      token: tokenArg, branch: z.string().min(1).max(120),
      company: z.string().max(120).optional(), section: z.string().max(60).optional(),
    }),
    response: z.object({ stamped: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = await requireUser(ctx, args.token);
      if (me.role !== "admin") throw new Error("ختم السجلات القديمة لمدير النظام فقط");
      if (args.branch === "*") throw new Error("حدد فرعاً حقيقياً");
      const conds = [eq(schema.records.branch, ""), ne(schema.records.section, "audit-log")];
      if (args.section) conds.push(eq(schema.records.section, args.section));
      const where = and(...conds);
      const [c] = await db.select({ n: count() }).from(schema.records).where(where);
      const n = c?.n ?? 0;
      if (n === 0) return { stamped: 0 };
      await mutateWithAudit(db, me.username, "ختم سجلات قديمة", args.branch,
        `خُتم ${n} سجل بلا فرع${args.section ? ` في قسم ${args.section}` : ""}`,
        (auditInsert) => [
          // Prefer the branch already recorded inside fields (demo/legacy
          // rows carry it there); the rest get the admin-chosen branch.
          db.update(schema.records)
            .set({ branch: sql`json_extract(${schema.records.fields}, '$.branch')` })
            .where(and(where, sql`json_valid(${schema.records.fields}) AND json_extract(${schema.records.fields}, '$.branch') IS NOT NULL AND json_extract(${schema.records.fields}, '$.branch') != ''`)),
          // Second update is restricted to records with NO branch inside
          // their JSON fields — it can never overwrite a branch the first
          // update just stamped from fields.branch (or any JSON branch),
          // regardless of batch statement visibility.
          db.update(schema.records)
            .set({ branch: args.branch, ...(args.company ? { company: args.company } : {}) })
            .where(and(where, sql`(NOT json_valid(${schema.records.fields})
              OR json_extract(${schema.records.fields}, '$.branch') IS NULL
              OR json_extract(${schema.records.fields}, '$.branch') = '')`)),
          auditInsert,
        ]);
      ctx.invalidateQueries();
      return { stamped: n };
    },
  }),
} satisfies ActionsModule;
