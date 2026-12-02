import { parseEvent, type AppEvent } from "@app-ata/events";
import type { Pool } from "pg";

export type StoredEvent = AppEvent & { seq: number };

export type EventFilter = {
  type?: AppEvent["type"];
  channelId?: string;
  afterSeq?: number;
  limit?: number;
  /** Take the newest `limit` matching events instead of the oldest. Results stay oldest-first. */
  latest?: boolean;
};

/**
 * Append-only event store. Two implementations:
 * - InMemoryEventStore: tests and quick local runs without Docker.
 * - PgEventStore: real Postgres (`events` table, see migrations/).
 */
export interface EventStore {
  /** Append an event. Appending the same event id twice is a no-op (idempotent). */
  append(event: AppEvent): Promise<StoredEvent>;
  list(filter?: EventFilter): Promise<StoredEvent[]>;
}

function matches(e: StoredEvent, f: EventFilter): boolean {
  if (f.type && e.type !== f.type) return false;
  if (f.afterSeq !== undefined && e.seq <= f.afterSeq) return false;
  if (f.channelId && (e.payload as { channelId?: string }).channelId !== f.channelId) return false;
  return true;
}

export class InMemoryEventStore implements EventStore {
  private events: StoredEvent[] = [];

  async append(event: AppEvent): Promise<StoredEvent> {
    const existing = this.events.find((e) => e.id === event.id);
    if (existing) return existing;
    const stored = { ...event, seq: this.events.length + 1 };
    this.events.push(stored);
    return stored;
  }

  async list(filter: EventFilter = {}): Promise<StoredEvent[]> {
    const found = this.events.filter((e) => matches(e, filter));
    const limit = filter.limit ?? 100;
    // Not slice(-limit): slice(-0) would return everything.
    return filter.latest ? found.slice(Math.max(found.length - limit, 0)) : found.slice(0, limit);
  }
}

type Row = {
  seq: string;
  id: string;
  type: string;
  version: number;
  actor: string;
  occurred_at: Date;
  payload: unknown;
};

function fromRow(r: Row): StoredEvent {
  const evt = parseEvent({
    id: r.id,
    type: r.type,
    version: r.version,
    actor: r.actor,
    occurredAt: r.occurred_at.toISOString(),
    payload: r.payload,
  });
  return { ...evt, seq: Number(r.seq) };
}

export class PgEventStore implements EventStore {
  constructor(private pool: Pool) {}

  async append(event: AppEvent): Promise<StoredEvent> {
    const res = await this.pool.query<Row>(
      `INSERT INTO events (id, type, version, actor, occurred_at, payload)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO NOTHING
       RETURNING *`,
      [event.id, event.type, event.version, event.actor, event.occurredAt, event.payload],
    );
    if (res.rows[0]) return fromRow(res.rows[0]);
    const again = await this.pool.query<Row>("SELECT * FROM events WHERE id = $1", [event.id]);
    return fromRow(again.rows[0]!);
  }

  async list(filter: EventFilter = {}): Promise<StoredEvent[]> {
    const where: string[] = [];
    const args: unknown[] = [];
    if (filter.type) {
      args.push(filter.type);
      where.push(`type = $${args.length}`);
    }
    if (filter.channelId) {
      args.push(filter.channelId);
      where.push(`payload->>'channelId' = $${args.length}`);
    }
    if (filter.afterSeq !== undefined) {
      args.push(filter.afterSeq);
      where.push(`seq > $${args.length}`);
    }
    args.push(filter.limit ?? 100);
    const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
    // latest: pick the newest rows first, then flip them back to oldest-first.
    const sql = filter.latest
      ? `SELECT * FROM (SELECT * FROM events ${whereSql} ORDER BY seq DESC LIMIT $${args.length}) newest
         ORDER BY seq ASC`
      : `SELECT * FROM events ${whereSql} ORDER BY seq ASC LIMIT $${args.length}`;
    const res = await this.pool.query<Row>(sql, args);
    return res.rows.map(fromRow);
  }
}
