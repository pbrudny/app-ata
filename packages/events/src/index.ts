/**
 * Event catalog for app-ata.
 *
 * Every state change in the system is an event. Teams never read each other's
 * tables: they publish events defined here and subscribe to the ones they need.
 *
 * Rules (see docs/events.md):
 * - Event names are `<aggregate>.<past_tense_verb>`, e.g. `message.posted`.
 * - Payloads are versioned. A breaking change = new version, never an edit.
 * - Adding or changing an event needs a review from the Platform team.
 */
import { z } from "zod";

/** Login of a user (GitHub login). */
const Login = z.string().min(1).max(39);

/** Payload schemas, keyed by event type. Status in comments: implemented | draft. */
export const payloads = {
  // implemented — Messaging team
  "message.posted": z.object({
    messageId: z.uuid(),
    channelId: z.string().min(1),
    text: z.string().min(1).max(4000),
    threadId: z.uuid().optional(),
  }),

  // draft — Messaging team
  "reaction.added": z.object({
    messageId: z.uuid(),
    emoji: z.string().min(1).max(32),
  }),
  "reaction.removed": z.object({
    messageId: z.uuid(),
    emoji: z.string().min(1).max(32),
  }),

  // draft — Attendance team
  "attendance.checked_in": z.object({
    classId: z.string().min(1),
  }),
  "attendance.confirmed": z.object({
    classId: z.string().min(1),
    student: Login,
  }),

  // draft — Tasks team
  "task.submitted": z.object({
    taskId: z.string().min(1),
    prUrl: z.url(),
  }),

  // draft — Points & Notifications team
  "points.awarded": z.object({
    student: Login,
    points: z.number().int().min(-10).max(10),
    reason: z.string().max(200),
  }),
} as const;

export type EventType = keyof typeof payloads;
export const eventTypes = Object.keys(payloads) as EventType[];

export type PayloadOf<T extends EventType> = z.infer<(typeof payloads)[T]>;

/** Envelope shared by every event. */
export const envelope = z.object({
  id: z.uuid(),
  type: z.enum(eventTypes as [EventType, ...EventType[]]),
  version: z.literal(1),
  occurredAt: z.iso.datetime(),
  actor: Login,
  payload: z.unknown(),
});

export type AppEvent<T extends EventType = EventType> = {
  id: string;
  type: T;
  version: 1;
  occurredAt: string;
  actor: string;
  payload: PayloadOf<T>;
};

/** Validate an unknown value (e.g. from the network or the DB) as an event. Throws on error. */
export function parseEvent(value: unknown): AppEvent {
  const env = envelope.parse(value);
  const payload = payloads[env.type].parse(env.payload);
  return { ...env, payload } as AppEvent;
}

/** Build a new, validated event. `id` and `occurredAt` are generated. */
export function makeEvent<T extends EventType>(
  type: T,
  payload: PayloadOf<T>,
  actor: string,
  now: Date = new Date(),
): AppEvent<T> {
  return parseEvent({
    id: crypto.randomUUID(),
    type,
    version: 1,
    occurredAt: now.toISOString(),
    actor,
    payload,
  }) as AppEvent<T>;
}
