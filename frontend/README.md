# Lumify frontend

The Lumify web app: the public landing page plus two signed-in dashboards — one for the person
using Lumify, one for a parent or guardian supporting them (with consent).

| | |
| - | - |
| Framework | React 19 + TypeScript (strict) |
| Build | Vite |
| Styling | Tailwind CSS 3 (warm SOBA palette, DM Serif Display + Inter) |
| Routing | React Router |
| Charts / icons | Recharts, Lucide React |
| Motion | CSS animations, Lenis smooth scrolling on public pages (off with reduced motion) |

## Develop

```bash
npm ci
npm run dev        # http://localhost:5174 — proxies /v1 and /health to the local API
npm test           # unit tests
npm run lint
npm run build      # type-check + production build
```

Run the API first (`cd ../backend && go run ./cmd/vercel`). The proxy target can be changed
with `LUMIFY_API_TARGET` in `.env.local`.

## Structure

| Path | Purpose |
| --- | --- |
| `src/pages/public` | Landing page (Detect · Support · Grow) |
| `src/components/landing` | Landing sections, navbar, motion helpers |
| `src/pages/user` | Overview, Daily Motivation, SOS, Community preview |
| `src/pages/connected` | Mood, journal, toolkit, Talk to Lumify, Circle of Trust, support, privacy, settings, guardian |
| `src/api` | API client, chat (browser speech), generated types (`schema.ts`) |
| `src/components/ui` | Shared UI, logo and the brown bear mascot (`LumifyBear`) |

## Integration

- The browser always calls the same origin: `/v1/...`. On Vercel, the root `vercel.json`
  sends `/v1`, `/health` and `/api` to the `backend` service and everything else here.
- Sessions use secure, HTTP-only cookies; writes send a CSRF token and an idempotency key.
- **No secrets in the frontend.** `VITE_*` variables are public; none are required.
- After changing `../backend/openapi.yaml`, run `npm run api:types` (needs Python + PyYAML).

## Tone

This is a mental health product: calm colours, generous spacing, short clear copy, no
nudges that pull people back in. Show patterns, never diagnoses.
