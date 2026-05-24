# Rocket Man

**Rocket Man** is a downloadable local Chromium browser that combines:

- **RPA** — record human actions, save workflows, replay with Playwright (monkey-see-monkey-do, upgraded)
- **E2E testing** — run Playwright Test specs with pass/fail assertions for deployment smoke checks
- **Local REST API** — control from Cursor, CI, or any HTTP client at `http://127.0.0.1:3947`

Web UI: [rocketman.vercel.app](https://rocketman.vercel.app)

## Quick start

```bash
cd rocketman
npm install
npx playwright install chromium

# Terminal 1 — Playwright engine + API
npm run dev:server

# Terminal 2 — Web UI (or use Vercel-hosted UI)
npm run dev:web

# Terminal 3 — Electron desktop shell (optional)
npm run dev:electron
```

Open http://localhost:3000 or launch the Electron app.

## Architecture

```text
┌─────────────────────────────────────────────────┐
│  Web UI (Vercel or localhost:3000)              │
│  Home · Automate (RPA) · E2E Tests · Download   │
└────────────────────┬────────────────────────────┘
                     │ IPC (Electron) or fetch
┌────────────────────▼────────────────────────────┐
│  Local server :3947 (Playwright engine)         │
│  RPA record/replay · E2E runner · REST API       │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│  Playwright Chromium (persistent profile)       │
└─────────────────────────────────────────────────┘
```

## REST API (for Cursor / AI)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/status` | Engine mode, URL, step count |
| GET | `/events` | SSE status/step stream |
| POST | `/browser/launch` | Launch Chromium |
| POST | `/browser/navigate` | `{ "url": "..." }` |
| GET | `/browser/snapshot` | Page a11y snapshot |
| POST | `/browser/click` | `{ "selector": "..." }` |
| POST | `/browser/type` | `{ "selector", "text" }` |
| POST | `/rpa/record/start` | Start recording |
| POST | `/rpa/record/stop` | Stop → returns steps |
| POST | `/rpa/run` | `{ "workflow", "variables" }` |
| GET | `/workflows` | List saved workflows |
| POST | `/workflows` | Save workflow |
| POST | `/e2e/run` | Run Playwright Test suite |

Example for Cursor:

```bash
curl -X POST http://127.0.0.1:3947/browser/navigate \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://staging.myapp.com"}'

curl -X POST http://127.0.0.1:3947/e2e/run \
  -H 'Content-Type: application/json' \
  -d '{"grep":"smoke"}'
```

## vs Monkey See Monkey Do

| | MSMD | Rocket Man |
|---|------|------------|
| Browser engine | Electron BrowserView | **Playwright Chromium** |
| Replay | DOM executeJavaScript | **Playwright locators** |
| E2E assertions | ✗ | **✓ Playwright Test** |
| External API | ✗ | **✓ REST :3947** |
| AI / Cursor | ✗ | **✓ HTTP endpoints** |

## Deploy web to Vercel

```bash
cd web
vercel --prod
```

Set project name to `rocketman` for `rocketman.vercel.app`.

## Download (pre-built DMG — no local build)

1. Go to **[rocketman-nine.vercel.app/download](https://rocketman-nine.vercel.app/download)**
2. Download the DMG for your Mac (Apple Silicon or Intel)
3. Drag **Rocket Man** to Applications and open

DMGs are built automatically by GitHub Actions when a version tag is pushed (`v1.0.0`, etc.).

## Build macOS app (maintainers only)

```bash
npm run build:mac
```

Output in `dist/`.

## License

Private / proprietary.
