# Lumify frontend

The Lumify web app, live at [lumify.id](https://lumify.id). It holds the public landing and About
pages plus two signed-in dashboards: one for the person using Lumify, and one for a parent or
guardian who supports them with consent.

| | |
| - | - |
| Framework | React 19 + TypeScript 6 (strict) |
| Build | Vite 8 |
| Styling | Tailwind CSS 3 (warm cream and honey palette, DM Serif Display + Inter, Fredoka wordmark) |
| Routing | React Router 7 |
| Charts, maps, icons | Recharts, Leaflet (MoodMap and provider map), Lucide React |
| PDF | jsPDF (wellbeing report for professionals) |
| Motion | CSS animations, Lenis smooth scrolling on public pages (off with reduced motion) |

## Develop

```bash
npm ci
npm run dev        # http://localhost:5174, proxies /v1 and /health to the local API
npm test           # unit tests (node --test)
npm run lint       # oxlint
npm run build      # type-check + production build
```

Run the API first (`cd ../backend && go run ./cmd/vercel`). The proxy target can be changed
with `LUMIFY_API_TARGET` in `.env.local`.

## Structure

| Path | Purpose |
| --- | --- |
| `src/pages/public` | Landing page (Detect · Support · Grow), About story, 404 |
| `src/pages/auth` | Log in (with one-click demo accounts), sign up, onboarding |
| `src/pages/user` | Overview, Journal & check-in, WHO-5, Focus timer, Grounding & breathing, Motivation, SOS, Community, MoodMap, Learn, Professional support |
| `src/pages/connected` | Talk to Lumify, Circle of Trust, Companion devices, personalization, privacy, settings |
| `src/pages/guardian` | Guardian wellbeing view, safety alerts, guardian guide |
| `src/pages/shared` | The "More" menu for both roles |
| `src/components` | Landing, About, dashboard, focus, voice, charts, community and shared UI (including the `LumifyBear` mascot) |
| `src/api` | API client, chat with browser speech, generated types (`schema.ts`) |
| `src/content` | Articles, community rooms, MoodMap data, guardian guide |
| `src/i18n` | Bahasa Indonesia and English |

## Integration

- The browser always calls the same origin: `/v1/...`. On Vercel, the root `vercel.json`
  sends `/v1`, `/health` and `/api` to the `backend` service and everything else here.
- Sessions use secure, HTTP-only cookies. Writes send a CSRF token and an idempotency key.
- **No secrets in the frontend.** `VITE_*` variables are public, and none are required.
- After changing `../backend/openapi.yaml`, run `npm run api:types` (needs Python + PyYAML).

## Tone

This is a mental health product: calm colours, generous spacing, short clear copy, and no
nudges that pull people back in. Show patterns, never diagnoses.
