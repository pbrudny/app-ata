import { makeEvent } from "@app-ata/events";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
import { EventBus } from "../src/bus";
import { InMemoryEventStore, type StoredEvent } from "../src/eventStore";

async function setup() {
  const store = new InMemoryEventStore();
  const app = await buildApp({ store, bus: new EventBus() });
  return { app, store };
}

const post = (text: string) =>
  makeEvent("message.posted", { messageId: crypto.randomUUID(), channelId: "general", text }, "octocat");

describe("GET /events", () => {
  it("returns the latest 50 events by default, newest last", async () => {
    const { app, store } = await setup();
    for (let i = 1; i <= 60; i++) await store.append(post(`m${i}`));

    const res = await app.inject({ method: "GET", url: "/events" });
    expect(res.statusCode).toBe(200);
    const seqs = res.json().map((e: StoredEvent) => e.seq);
    expect(seqs).toHaveLength(50);
    expect(seqs[0]).toBe(11);
    expect(seqs.at(-1)).toBe(60);
  });

  it("filters by ?type= and respects ?limit=", async () => {
    const { app, store } = await setup();
    await store.append(post("one"));
    await store.append(makeEvent("attendance.checked_in", { classId: "lab-01" }, "octocat"));
    await store.append(post("two"));
    await store.append(post("three"));

    const res = await app.inject({ method: "GET", url: "/events?type=message.posted&limit=2" });
    expect(res.statusCode).toBe(200);
    const events: StoredEvent[] = res.json();
    expect(events.map((e) => e.type)).toEqual(["message.posted", "message.posted"]);
    expect(events.map((e) => (e.payload as { text: string }).text)).toEqual(["two", "three"]);
  });

  it("accepts limit=200", async () => {
    const { app } = await setup();
    const res = await app.inject({ method: "GET", url: "/events?limit=200" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([]);
  });

  it.each(["0", "201", "-1", "1.5", "abc", ""])("rejects limit=%j with 400", async (limit) => {
    const { app } = await setup();
    const res = await app.inject({ method: "GET", url: `/events?limit=${limit}` });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toHaveProperty("error");
  });

  it("rejects an unknown event type with 400", async () => {
    const { app } = await setup();
    const res = await app.inject({ method: "GET", url: "/events?type=nope.happened" });
    expect(res.statusCode).toBe(400);
  });
});
