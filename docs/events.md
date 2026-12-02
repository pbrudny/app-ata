# Event catalog

Source of truth: [`packages/events/src/index.ts`](../packages/events/src/index.ts).

## Envelope (every event)

| Field | Meaning |
|---|---|
| `id` | UUID, unique. Used for idempotency. |
| `type` | `<aggregate>.<past_tense_verb>`, e.g. `message.posted` |
| `version` | Payload version, starts at 1 |
| `occurredAt` | ISO timestamp |
| `actor` | GitHub login of who caused it |
| `payload` | Type-specific data, validated by zod |

## Events

| Event | Owner | Status | Payload |
|---|---|---|---|
| `message.posted` | Messaging | implemented | `messageId, channelId, text, threadId?` |
| `reaction.added` | Messaging | draft | `messageId, emoji` |
| `attendance.checked_in` | Attendance | draft | `classId` |
| `attendance.confirmed` | Attendance | draft | `classId, student` |
| `task.submitted` | Tasks | draft | `taskId, prUrl` |
| `points.awarded` | Points & Notifications | draft | `student, points, reason` |

Draft = schema exists, nothing produces or consumes it yet. Your team turns it into "implemented".

## Rules

1. Name = fact in the past tense. `message.posted`, not `postMessage` (that is a command).
2. Events are immutable. Never edit or delete a stored event. To undo, emit a new event (`reaction.removed`).
3. Payload changes:
   - adding an **optional** field: OK, same version;
   - anything else (rename, remove, make required, change type): new version.
4. Payload carries ids, not whole objects. Small and stable.
5. Handlers must be idempotent: store the last processed `seq` or check the event `id`.
6. New events come in their own PR to `packages/events`, with a test, reviewed by Platform.

## Homework (first week)

For each event, list its name, payload, producing team, and consuming teams here; define and validate its schema in `packages/events/src/index.ts`. Each team should contribute 5–10 events.
