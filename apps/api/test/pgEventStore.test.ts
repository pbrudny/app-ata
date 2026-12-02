import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { makeEvent } from "@app-ata/events";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PgEventStore } from "../src/eventStore";

// Runs only when DATABASE_URL is set (CI sets it; locally: `npm run db:up` first).
const url = process.env.DATABASE_URL;

describe.skipIf(!url)("PgEventStore (integration)", () => {
  let pool: pg.Pool;
  let store: PgEventStore;

  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: url });
    await pool.query(await readFile(join(import.meta.dirname, "..", "migrations", "001_events.sql"), "utf8"));
    store = new PgEventStore(pool);
  });

  afterAll(async () => {
    await pool?.end();
  });

  it("appends idempotently and filters by channel", async () => {
    const channelId = `test-${crypto.randomUUID()}`;
    const evt = makeEvent("message.posted", { messageId: crypto.randomUUID(), channelId, text: "hi" }, "octocat");
    const a = await store.append(evt);
    const b = await store.append(evt);
    expect(b.seq).toBe(a.seq);
    const listed = await store.list({ channelId });
    expect(listed).toHaveLength(1);
    expect(listed[0]!.payload).toEqual(evt.payload);
  });

  it("latest: returns the newest events, oldest-first", async () => {
    const channelId = `test-${crypto.randomUUID()}`;
    for (const text of ["one", "two", "three"]) {
      await store.append(makeEvent("message.posted", { messageId: crypto.randomUUID(), channelId, text }, "octocat"));
    }
    const listed = await store.list({ channelId, limit: 2, latest: true });
    expect(listed.map((e) => (e.payload as { text: string }).text)).toEqual(["two", "three"]);
  });
});
