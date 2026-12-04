import { describe, expect, it } from "vitest";
import { eventTypes, makeEvent, parseEvent } from "../src/index";

describe("event catalog", () => {
  it("builds a valid message.posted event", () => {
    const evt = makeEvent(
      "message.posted",
      { messageId: crypto.randomUUID(), channelId: "general", text: "hello" },
      "octocat",
    );
    expect(evt.type).toBe("message.posted");
    expect(evt.version).toBe(1);
    expect(parseEvent(JSON.parse(JSON.stringify(evt)))).toEqual(evt);
  });

  it("round-trips a valid reaction.removed event", () => {
    const evt = makeEvent(
      "reaction.removed",
      { messageId: crypto.randomUUID(), emoji: "👍" },
      "octocat",
    );
    expect(parseEvent(JSON.parse(JSON.stringify(evt)))).toEqual(evt);
  });

  it("rejects an empty message", () => {
    expect(() =>
      makeEvent("message.posted", { messageId: crypto.randomUUID(), channelId: "general", text: "" }, "octocat"),
    ).toThrow();
  });

  it("rejects unknown event types", () => {
    expect(() =>
      parseEvent({
        id: crypto.randomUUID(),
        type: "message.deleted_forever",
        version: 1,
        occurredAt: new Date().toISOString(),
        actor: "octocat",
        payload: {},
      }),
    ).toThrow();
  });

  it("names every event <aggregate>.<past_tense_verb>", () => {
    for (const type of eventTypes) {
      expect(type).toMatch(/^[a-z]+\.[a-z_]+$/);
    }
  });
});
