import { makeEvent, type AppEvent } from "@app-ata/events";
import { describe, expect, it } from "vitest";
import { EventBus } from "../src/bus";
import type { StoredEvent } from "../src/eventStore";

/** The bus delivers stored events (with a seq), so add one like the event store would. */
const stored = (event: AppEvent, seq: number): StoredEvent => ({ ...event, seq });

const messagePosted = (seq: number) =>
  stored(makeEvent("message.posted", { messageId: crypto.randomUUID(), channelId: "general", text: "hello" }, "octocat"), seq);

describe("EventBus", () => {
  it("keeps calling other handlers when one throws, and reports the error once", async () => {
    const errors: Array<{ err: unknown; event: StoredEvent }> = [];
    const bus = new EventBus((err, event) => errors.push({ err, event }));
    const boom = new Error("handler failed");
    const received: StoredEvent[] = [];

    bus.subscribe("message.posted", () => {
      throw boom;
    });
    bus.subscribe("message.posted", (e) => {
      received.push(e);
    });

    const event = messagePosted(1);
    await bus.publish(event);

    expect(received).toEqual([event]);
    expect(errors).toHaveLength(1);
    expect(errors[0]!.err).toBe(boom);
    expect(errors[0]!.event).toBe(event);
  });

  it('delivers every event type to subscribe("*")', async () => {
    const bus = new EventBus();
    const received: StoredEvent[] = [];
    bus.subscribe("*", (e) => {
      received.push(e);
    });

    const first = messagePosted(1);
    const second = stored(makeEvent("attendance.checked_in", { classId: "lab-01" }, "octocat"), 2);
    await bus.publish(first);
    await bus.publish(second);

    expect(received.map((e) => e.type)).toEqual(["message.posted", "attendance.checked_in"]);
    expect(received).toEqual([first, second]);
  });
});
