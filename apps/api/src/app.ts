import cors from "@fastify/cors";
import { eventTypes, makeEvent, type EventType } from "@app-ata/events";
import fastifyStatic from "@fastify/static";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import { z } from "zod";
import type { EventBus } from "./bus";
import type { EventStore } from "./eventStore";

export type Deps = {
  store: EventStore;
  bus: EventBus;
  logger?: boolean;
  /** Route prefix. "" in dev (Vite strips /api), "/api" in production (one container serves app + API). */
  prefix?: string;
  /** Folder with the built PWA (apps/web/dist). Served at / in production. */
  staticDir?: string;
};

/** Hard-coded for the skeleton. Channels as events = Messaging backlog. */
export const CHANNELS = [
  { id: "general", name: "general" },
  { id: "lab-01", name: "lab-01" },
  { id: "random", name: "random" },
];

/**
 * DEV-ONLY authentication: the user's GitHub login comes from the `x-dev-user`
 * header. Replace with GitHub OAuth (Platform backlog) before any real data.
 */
function currentUser(req: FastifyRequest): string | null {
  const login = req.headers["x-dev-user"];
  return typeof login === "string" && /^[A-Za-z0-9-]{1,39}$/.test(login) ? login : null;
}

const PostMessage = z.object({ text: z.string().trim().min(1).max(4000) });

/** Query for GET /events. Unknown types and bad limits are rejected at the edge (400). */
const EventsQuery = z.object({
  type: z.enum(eventTypes as [EventType, ...EventType[]]).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export async function buildApp({ store, bus, logger = false, prefix = "", staticDir }: Deps) {
  const app = Fastify({ logger });
  await app.register(cors, { origin: true });
  await app.register((api, _opts, done) => {
    registerRoutes(api, store, bus);
    done();
  }, { prefix });

  if (staticDir) {
    await app.register(fastifyStatic, {
      root: staticDir,
      // index.html and the service worker must always be revalidated, or clients get stuck on old versions.
      setHeaders: (res, path) => {
        if (/(index\.html|sw\.js|registerSW\.js|manifest\.webmanifest)$/.test(path)) {
          res.header("cache-control", "no-cache");
        }
      },
    });
    // SPA fallback: unknown non-API GETs get index.html (client-side routing).
    app.setNotFoundHandler((req, reply) => {
      if (req.method === "GET" && !(prefix && req.url.startsWith(prefix))) {
        return reply.header("cache-control", "no-cache").sendFile("index.html");
      }
      return reply.code(404).send({ error: "not found" });
    });
  }

  return app;
}

function registerRoutes(app: FastifyInstance, store: EventStore, bus: EventBus) {
  app.get("/health", async () => ({ ok: true }));

  app.get("/channels", async () => CHANNELS);

  /** Debug: the raw event log, newest `limit` events, oldest-first (newest last). */
  app.get("/events", async (req, reply) => {
    const query = EventsQuery.safeParse(req.query);
    if (!query.success) return reply.code(400).send({ error: z.prettifyError(query.error) });
    return store.list({ type: query.data.type, limit: query.data.limit, latest: true });
  });

  app.get<{ Params: { channelId: string } }>("/channels/:channelId/messages", async (req, reply) => {
    const { channelId } = req.params;
    if (!CHANNELS.some((c) => c.id === channelId)) return reply.code(404).send({ error: "no such channel" });
    const events = await store.list({ type: "message.posted", channelId });
    return events.map((e) => ({
      seq: e.seq,
      author: e.actor,
      occurredAt: e.occurredAt,
      ...(e.payload as object),
    }));
  });

  app.post<{ Params: { channelId: string } }>("/channels/:channelId/messages", async (req, reply) => {
    const user = currentUser(req);
    if (!user) return reply.code(401).send({ error: "missing x-dev-user header" });
    const { channelId } = req.params;
    if (!CHANNELS.some((c) => c.id === channelId)) return reply.code(404).send({ error: "no such channel" });
    const body = PostMessage.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: z.prettifyError(body.error) });

    // 1. Decide: build the event. 2. Persist: append to the log. 3. Notify: publish on the bus.
    const event = makeEvent(
      "message.posted",
      { messageId: crypto.randomUUID(), channelId, text: body.data.text },
      user,
    );
    const stored = await store.append(event);
    await bus.publish(stored);
    return reply.code(201).send(stored);
  });
}
