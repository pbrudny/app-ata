# apps/web — rules for agents

Progressive Web App: Vite + React 19 + TypeScript + `vite-plugin-pwa`. Runs on laptops and phones,
installable from the browser. Also follow the root `AGENTS.md`.

## Commands (from the repo root)

```bash
npm run dev:web                       # Vite on :5173, --host so phones on the same Wi-Fi can open it
npm run build -w @app-ata/web         # typecheck + production build (dist/)
npm run typecheck -w @app-ata/web
```

## Rules

- All API calls go through `src/api.ts`, relative to `/api`. Never hard-code `localhost:3000`:
  Vite proxies `/api` to the API in dev (see `vite.config.ts`).
- Realtime = Socket.IO events from the API. Treat every incoming event as possibly duplicated:
  dedupe by id (`messageId`, event `id`).
- Mobile first: test at 375px width, respect `env(safe-area-inset-*)`, touch targets ≥ 44px.
- The service worker must never cache `/api/*` responses (see `workbox` in `vite.config.ts`).
- PWA install and Web Push need HTTPS (localhost is fine). On a phone over plain LAN HTTP the app
  works, but is not installable.
- No UI library without a team decision (the App shell team owns the design system, see `docs/teams.md`).
- Browser APIs with weak iOS support (push, background sync, storage limits): check
  caniuse.com / MDN before relying on them and say so in the PR.
