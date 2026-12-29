// Rerunnable acceptance tests for Layla closure items C-02, H-01, H-04,
// M-04, M-06 (+ permissions). Run: bun test tests/
// Uses an in-memory libSQL DB with the real drizzle migrations applied.
// No production data, no publishing.
import { describe, expect, test } from "bun:test";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Actions, sniffMime } from "../server/src/actions";
import { seedRows } from "../server/src/config";
import * as schema from "../server/src/schema";

const ROOT = join(import.meta.dir, "..");

async function freshDb() {
  const client = createClient({ url: ":memory:" });
  const files = readdirSync(join(ROOT, "drizzle")).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    const sql = readFileSync(join(ROOT, "drizzle", f), "utf8");
    for (const stmt of sql.split("--> statement-breakpoint")) {
      if (stmt.trim()) await client.execute(stmt);
    }
  }
  const db = drizzle(client, { schema });
  const ctx = {
    db: () => db,
    viewer: { isOwner: true },
    invalidateQueries: () => {},
  } as never;
  return { client, db, ctx };
}

type Ctx = never;
const call = (name: keyof typeof Actions, ctx: Ctx, args: unknown) =>
  (Actions[name] as { handler: (c: Ctx, a: unknown) => Promise<any> }).handler(ctx, args);

async function setup() {
  const { client, db, ctx } = await freshDb();
  const admin = await call("setupAdmin", ctx, { username: "admin", password: "admin-pass-123" });
  await call("createUser", ctx, {
    token: admin.token, username: "riyadh-fleet", password: "fleet-pass-123",
    role: "fleet", company: "*", branch: "فرع الرياض",
  });
  await call("createUser", ctx, {
    token: admin.token, username: "ops1", password: "ops-pass-12345",
    role: "ops", company: "*", branch: "*",
  });
  await call("createUser", ctx, {
    token: admin.token, username: "acct", password: "acct-pass-1234",
    role: "accountant", company: "*", branch: "*",
  });
  const fleet = await call("login", ctx, { username: "riyadh-fleet", password: "fleet-pass-123" });
  const ops = await call("login", ctx, { username: "ops1", password: "ops-pass-12345" });
  const acct = await call("login", ctx, { username: "acct", password: "acct-pass-1234" });
  return { client, db, ctx, admin, fleet, ops, acct };
}

describe("C-02 empty-branch isolation + stamping tool", () => {
  test("branch user cannot see empty-branch record; admin/ops can; stamp fixes it", async () => {
    const { ctx, admin, fleet, ops } = await setup();
    const { record } = await call("saveRecord", ctx, {
      token: admin.token, section: "vehicles",
      fields: { vehicle: "شاحنة قديمة", status: "متاحة" }, // no branch -> legacy unstamped
    });
    expect(record.branch).toBe("");

    const fleetList = await call("listRecords", ctx, { token: fleet.token, section: "vehicles" });
    expect(fleetList.records.find((r: any) => r.id === record.id)).toBeUndefined();

    const opsList = await call("listRecords", ctx, { token: ops.token, section: "vehicles" });
    expect(opsList.records.find((r: any) => r.id === record.id)).toBeDefined();

    // Non-admin cannot stamp.
    await expect(call("stampLegacyRecords", ctx, { token: fleet.token, branch: "فرع الرياض" }))
      .rejects.toThrow();

    const { stamped } = await call("stampLegacyRecords", ctx, {
      token: admin.token, branch: "فرع الرياض", section: "vehicles",
    });
    expect(stamped).toBe(1);

    const after = await call("listRecords", ctx, { token: fleet.token, section: "vehicles" });
    expect(after.records.find((r: any) => r.id === record.id)?.branch).toBe("فرع الرياض");
  });

  test("stamp prefers branch recorded inside fields over the chosen default", async () => {
    const { client, ctx, admin } = await setup();
    await client.execute(
      `INSERT INTO records (section,code,title,status,fields,archived,sort,company,branch,owner,created_at)
       VALUES ('vehicles','OLD1','قديمة','متاحة','{"vehicle":"قديمة","branch":"فرع جدة"}',0,1,'شركة أصلية','',  'admin',0),
              ('vehicles','OLD2','قديمة٢','متاحة','{"vehicle":"قديمة٢"}',0,2,'','',  'admin',0),
              ('vehicles','OLD3','قديمة٣','متاحة','{"vehicle":"قديمة٣","branch":""}',0,3,'','',  'admin',0)`,
    );
    await call("stampLegacyRecords", ctx, {
      token: admin.token, branch: "فرع الرياض", company: "شركة مختارة",
    });
    const rows = await client.execute("SELECT code, branch, company FROM records WHERE code LIKE 'OLD%' ORDER BY code");
    // JSON branch wins; second update (chosen branch/company) must NOT
    // touch OLD1 because its JSON carries a branch.
    expect(rows.rows[0]).toMatchObject({ code: "OLD1", branch: "فرع جدة", company: "شركة أصلية" });
    // No JSON branch (missing or empty) gets the chosen branch + company.
    expect(rows.rows[1]).toMatchObject({ code: "OLD2", branch: "فرع الرياض", company: "شركة مختارة" });
    expect(rows.rows[2]).toMatchObject({ code: "OLD3", branch: "فرع الرياض", company: "شركة مختارة" });
  });

  test("branch user writes are stamped with own branch; other branch invisible", async () => {
    const { ctx, admin, fleet } = await setup();
    const mine = await call("saveRecord", ctx, {
      token: fleet.token, section: "vehicles",
      fields: { vehicle: "شاحنة الرياض", status: "متاحة", branch: "فرع جدة" },
    });
    expect(mine.record.branch).toBe("فرع الرياض"); // cannot spoof another branch
    await call("saveRecord", ctx, {
      token: admin.token, section: "vehicles",
      fields: { vehicle: "شاحنة جدة", status: "متاحة", branch: "فرع جدة" },
    });
    const list = await call("listRecords", ctx, { token: fleet.token, section: "vehicles" });
    expect(list.records.map((r: any) => r.title)).toEqual(["شاحنة الرياض"]);
  });
});

describe("permissions", () => {
  test("accountant cannot write fleet sections; audit chain verify is admin/ops only", async () => {
    const { ctx, acct, fleet, ops } = await setup();
    await expect(call("saveRecord", ctx, {
      token: acct.token, section: "vehicles", fields: { vehicle: "x", status: "متاحة" },
    })).rejects.toThrow();
    await expect(call("verifyAuditChain", ctx, { token: fleet.token })).rejects.toThrow();
    const v = await call("verifyAuditChain", ctx, { token: ops.token });
    expect(v.ok).toBe(true);
  });
});

describe("H-01 audit chain under concurrency", () => {
  test("20 parallel mutations: no fork, chain verifies, every mutation kept", async () => {
    const { client, ctx, admin } = await setup();
    const results = await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) => call("saveRecord", ctx, {
        token: admin.token, section: "vehicles",
        fields: { vehicle: `شاحنة متزامنة ${i}`, status: "متاحة", branch: "فرع الرياض" },
      })),
    );
    expect(results.filter((r) => r.status === "fulfilled").length).toBe(20);
    const rows = await client.execute("SELECT COUNT(*) n, COUNT(DISTINCT prev_hash) d FROM audit_log");
    expect(Number(rows.rows[0]!.n)).toBe(Number(rows.rows[0]!.d)); // no two share a prev_hash
    const v = await call("verifyAuditChain", ctx, { token: admin.token });
    expect(v.ok).toBe(true);
    expect(v.checked).toBe(Number(rows.rows[0]!.n));
  });

  test("tampering with an audit row breaks verification at that row", async () => {
    const { client, ctx, admin } = await setup();
    await call("saveRecord", ctx, {
      token: admin.token, section: "vehicles",
      fields: { vehicle: "شاحنة تدقيق", status: "متاحة", branch: "فرع الرياض" },
    });
    await client.execute("UPDATE audit_log SET details='مزور' WHERE id=(SELECT MAX(id) FROM audit_log)");
    const v = await call("verifyAuditChain", ctx, { token: admin.token });
    expect(v.ok).toBe(false);
    expect(v.brokenId).toBeGreaterThan(0);
  });

  test("parallel demo seeds: exactly one seeds, audit in same batch, chain ok", async () => {
    const { client, ctx, admin } = await setup();
    const [a, b] = await Promise.all([
      call("seedDemo", ctx, { token: admin.token }),
      call("seedDemo", ctx, { token: admin.token }),
    ]);
    const seeded = [a.seeded, b.seeded].sort((x, y) => x - y);
    expect(seeded[0]).toBe(0);
    expect(seeded[1]).toBeGreaterThan(100);
    const n = await client.execute("SELECT COUNT(*) n FROM records");
    expect(Number(n.rows[0]!.n)).toBe(seeded[1]);
    const v = await call("verifyAuditChain", ctx, { token: admin.token });
    expect(v.ok).toBe(true);
  });
});

describe("H-04 real file upload/download", () => {
  test("roundtrip with sha256, scope enforcement, delete removes file", async () => {
    const { ctx, admin, fleet } = await setup();
    const content = "a,b\n1,2\n3,4\n";
    const up = await call("uploadFile", ctx, {
      token: admin.token, section: "file-review", name: "expenses.csv", mime: "text/csv",
      dataBase64: Buffer.from(content).toString("base64"),
      fields: { file: "expenses.csv", type: "ملف أعمال", uploadedBy: "admin", status: "قيد المراجعة", rows: "2", branch: "فرع جدة" },
    });
    expect(up.size).toBe(content.length);
    expect(up.record.fields.fileId).toBe(up.fileId);

    const got = await call("getFile", ctx, { token: admin.token, fileId: up.fileId });
    expect(Buffer.from(got.dataBase64, "base64").toString()).toBe(content);
    expect(got.sha256).toBe(up.sha256);

    // Branch-scoped user (الرياض) cannot download a جدة file.
    await expect(call("getFile", ctx, { token: fleet.token, fileId: up.fileId })).rejects.toThrow();

    // Bad mime rejected.
    await expect(call("uploadFile", ctx, {
      token: admin.token, section: "file-review", name: "x.exe", mime: "application/x-msdownload",
      dataBase64: Buffer.from("MZ").toString("base64"),
      fields: { file: "x.exe", status: "قيد المراجعة" },
    })).rejects.toThrow();

    await call("deleteRecord", ctx, { token: admin.token, id: up.record.id });
    await expect(call("getFile", ctx, { token: admin.token, fileId: up.fileId })).rejects.toThrow();
  });
});

describe("M-06 server pagination", () => {
  test("pages are disjoint, total/hasMore correct, pageSize capped by schema", async () => {
    const { ctx, admin } = await setup();
    for (let i = 0; i < 25; i++) {
      await call("saveRecord", ctx, {
        token: admin.token, section: "customers",
        fields: { nameAr: `عميل صفحة ${i}`, status: "نشط", branch: "فرع الرياض" },
      });
    }
    const p1 = await call("listRecords", ctx, { token: admin.token, section: "customers", page: 1, pageSize: 10 });
    const p2 = await call("listRecords", ctx, { token: admin.token, section: "customers", page: 2, pageSize: 10 });
    const p3 = await call("listRecords", ctx, { token: admin.token, section: "customers", page: 3, pageSize: 10 });
    expect(p1.total).toBe(25);
    expect(p1.hasMore).toBe(true);
    expect(p3.hasMore).toBe(false);
    expect(p3.records.length).toBe(5);
    const ids = [...p1.records, ...p2.records, ...p3.records].map((r: any) => r.id);
    expect(new Set(ids).size).toBe(25);
  });
});

describe("M-04 demo dates are timezone-fixed", () => {
  test("seed dates use fixed UTC calendar", () => {
    const rows = seedRows();
    const order = rows.find((r) => r.section === "orders" && r.fields.code === "ORD-5201");
    expect(order?.fields.loadAt?.startsWith("2026-12-17")).toBe(true); // 22 Dec - 5 days
    const doc = rows.find((r) => r.section === "documents");
    expect(doc?.fields.expiry).toBe("2027-05-11"); // 22 Dec 2026 + 140 days
  });
});

describe("H-04 content sniffing (magic bytes, not claimed MIME)", () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
  const exe = Buffer.from([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0]);
  test("sniffMime detects real types and rejects binaries as text", () => {
    expect(sniffMime(new Uint8Array(png))).toBe("image/png");
    expect(sniffMime(new Uint8Array(exe))).toBeNull();
    expect(sniffMime(new TextEncoder().encode("a,b\n1,2\n"))).toBe("text/csv");
    expect(sniffMime(new TextEncoder().encode("%PDF-1.7\n"))).toBe("application/pdf");
  });
  test("upload rejects content/claimed-MIME mismatch, accepts matching PNG", async () => {
    const { ctx, admin } = await setup();
    const fields = { file: "x", type: "ملف أعمال", uploadedBy: "admin", status: "قيد المراجعة", rows: "1", branch: "فرع الرياض" };
    // PNG bytes claiming to be CSV
    await expect(call("uploadFile", ctx, {
      token: admin.token, section: "file-review", name: "x.csv", mime: "text/csv",
      dataBase64: png.toString("base64"), fields,
    })).rejects.toThrow();
    // EXE bytes claiming to be PNG
    await expect(call("uploadFile", ctx, {
      token: admin.token, section: "file-review", name: "x.png", mime: "image/png",
      dataBase64: exe.toString("base64"), fields,
    })).rejects.toThrow();
    const up = await call("uploadFile", ctx, {
      token: admin.token, section: "file-review", name: "x.png", mime: "image/png",
      dataBase64: png.toString("base64"), fields,
    });
    const got = await call("getFile", ctx, { token: admin.token, fileId: up.fileId });
    expect(got.mime).toBe("image/png");
  });
});

describe("M-06 dashboard stats from full scoped data", () => {
  test("counts cover all records beyond one page; branch scope applies", async () => {
    const { ctx, admin, fleet } = await setup();
    for (let i = 0; i < 25; i++) {
      await call("saveRecord", ctx, {
        token: admin.token, section: "customers",
        fields: { nameAr: `عميل إحصاء ${i}`, status: "نشط", branch: "فرع الرياض" },
      });
    }
    await call("saveRecord", ctx, {
      token: admin.token, section: "vehicles",
      fields: { vehicle: "شاحنة جدة", status: "متاحة", branch: "فرع جدة" },
    });
    await call("saveRecord", ctx, {
      token: admin.token, section: "vehicles",
      fields: { vehicle: "شاحنة بلا فرع", status: "متاحة" },
    });
    await call("saveRecord", ctx, {
      token: admin.token, section: "documents",
      fields: { doc: "استمارة منتهية", status: "منتهي", branch: "فرع الرياض" },
    });

    const page = await call("listRecords", ctx, { token: admin.token, section: "customers", page: 1, pageSize: 10 });
    expect(page.records.length).toBe(10); // one page only
    const stats = await call("dashboardStats", ctx, { token: admin.token });
    const cust = stats.counts.find((c: any) => c.section === "customers" && c.status === "نشط");
    expect(cust.n).toBe(25); // aggregate sees beyond the page
    expect(stats.total).toBe(28);
    expect(stats.alertRecords.some((r: any) => r.section === "documents")).toBe(true);
    expect(stats.recentAudit.length).toBeGreaterThan(0);

    // Branch user (الرياض): جدة + empty-branch vehicles excluded from stats.
    const fleetStats = await call("dashboardStats", ctx, { token: fleet.token });
    const fleetVehicles = fleetStats.counts
      .filter((c: any) => c.section === "vehicles").reduce((a: number, c: any) => a + c.n, 0);
    expect(fleetVehicles).toBe(0);
    expect(fleetStats.total).toBe(26); // 25 customers + 1 document, all الرياض
    expect(fleetStats.recentAudit.length).toBe(0); // no audit access
  });
});
