# app-ata

Messenger (PWA, phone + laptop) for ATA classes, built by the Event Driven Programming class.
Live: **https://app-ata.atabuilderslab.pl** (see [docs/deploy.md](docs/deploy.md)).

Goal: replace Slack for our course — channels, threads, attendance, task submissions,
extra points and notifications — as an **event-driven system**.

```
 PWA (phone/laptop) ──HTTP──▶  Fastify API  ──append──▶  events table (Postgres, append-only)
        ▲                         │
        └──── Socket.IO ◀── event bus ◀── publish
```

## Quick start

Requirements: Node 22+, Docker, Git, a GitHub account, a browser (phone optional).

```bash
git clone https://github.com/pbrudny/app-ata.git && cd app-ata
npm install
npm run db:up                      # Postgres on localhost:5433
export DATABASE_URL=postgres://app:app@localhost:5433/app_ata
npm run dev:api                    # http://localhost:3000/health
```

On Windows PowerShell, `export` does not work. Set the variable with `$env:DATABASE_URL = "postgres://app:app@localhost:5433/app_ata"` instead.

Web app (second terminal):

```bash
npm run dev:web                    # http://localhost:5173
```

On your phone (same Wi-Fi): open `http://<laptop-LAN-IP>:5173` (Vite prints the Network URL).
Vite forwards `/api` to the API, so nothing else to configure.
Installing to the home screen and push notifications need HTTPS: they work on the deployed app, not over LAN HTTP.

Try the API without the app:

```bash
curl -X POST localhost:3000/channels/general/messages \
  -H 'x-dev-user: octocat' -H 'content-type: application/json' -d '{"text":"hello"}'
curl localhost:3000/channels/general/messages
```

Run everything CI runs: `npm run check`.

## Read next

- [AGENTS.md](AGENTS.md) — rules for you and your AI agent
- [CONTRIBUTING.md](CONTRIBUTING.md) — GitHub flow, PRs, reviews
- [docs/architecture.md](docs/architecture.md) — how the pieces fit
- [docs/events.md](docs/events.md) — the event catalog and its rules
- [docs/teams.md](docs/teams.md) — teams, ownership, backlog
- [docs/deploy.md](docs/deploy.md) — production setup
- [apps/web/AGENTS.md](apps/web/AGENTS.md) — rules for the PWA
- [docs/agents-setup.md](docs/agents-setup.md) — setting up Copilot / Cursor / Gemini
