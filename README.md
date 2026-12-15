# Lumify

**Detect. Support. Grow.** Lumify is a mental health companion for early support: a web app
(Lumify App) and a huggable AIoT plush (Lumify Companion). It helps people notice how they
feel, find support in the moment, and grow stronger over time, without judgment.

> Lumify is not a medical device, therapist or crisis service. It does not diagnose or
> treat. In an emergency in Indonesia, call **112** or **SEJIWA 119 ext. 8**.

## Features

| Detect | Support | Grow |
| --- | --- | --- |
| Mood check-in | Talk to Lumify (voice or text, AI) | Mood patterns & trends |
| Private journal | Daily motivation | Circle of Trust |
| Session reflections | Grounding & breathing toolkit | Professional support directory |
| | SOS panic protocol | Community & MoodMap (coming soon) |

Also: a guardian view (consent-based wellbeing pulse and safety alerts), privacy controls
(export, delete), accessibility settings (larger text, high contrast, reduced motion), and
device pairing for the Lumify Companion.

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Backend | Go 1.27 (`net/http`), one stateless server |
| Database | PostgreSQL (Neon) — migrations run automatically |
| Login | OpenID Connect (Auth0) |
| AI | Groq (text model) behind a safety pipeline; speech runs in the browser |
| Hosting | One Vercel project with two services: `frontend` and `backend` |

Everything above has a free tier. **Deploy guide (Bahasa Indonesia): [DEPLOYMENT.md](DEPLOYMENT.md).**

## Project structure

```text
vercel.json        Vercel services: frontend (/) and backend (/v1, /health, /api)
frontend/          React app (landing page + user and guardian dashboards)
backend/
  cmd/vercel/      API server entrypoint (Vercel and local)
  cmd/admin/       Offline tools: enroll a Companion device, import reviewed content
  serverless/      Stateless request handling, cron, Vercel defaults
  internal/        Auth, wellbeing, conversation + safety, support, jobs, store
  openapi.yaml     API contract (source of truth for routes and types)
  content/         Reviewed voice fallback pack (embedded in the binary)
iot/               Lumify Companion firmware (ESP32) — optional hardware
```

## Run locally

Requirements: Node.js 22.12+, Go 1.27.1, and a PostgreSQL database (a free Neon branch works).

```bash
# 1. Put your database URL in .env (DATABASE_URL=...). Keys are already generated.
# 2. Test login provider (no real accounts)
cd frontend && LUMIFY_TEST_OIDC=true node tests/oidc-provider.mjs
# 3. API (reads ../.env automatically) — new terminal
cd backend && go run ./cmd/vercel
# 4. Web app — new terminal
cd frontend && npm ci && npm run dev
```

Open <http://localhost:5174>, choose **Log In**, then **Sign in as test user**.
To try Talk to Lumify locally, add `GROQ_API_KEY` and set `VOICE_ENABLED=true` in `.env`.

## Tests

```bash
cd backend && go vet ./... && go test ./...
# Database tests run when LUMIFY_TEST_DATABASE_URL points at an empty PostgreSQL database.
cd frontend && npm test && npm run lint && npm run build
```

## Changing the API

Edit `backend/openapi.yaml`, then:

```bash
python backend/scripts/generate_contract.py   # backend route contract
cd frontend && npm run api:types              # frontend TypeScript types
```

## Safety and privacy principles

- Support, never diagnosis or treatment. Serious signals lead to people, not more AI.
- Every AI reply passes a safety check. If the AI cannot assess a message, Lumify shows a
  reviewed safety message instead of guessing.
- Private by default: conversation transcripts are not stored; only reflections the user
  chooses to save. Sensitive data is encrypted at rest.
- Guardians see patterns and alerts only with consent, never conversations or journals.
- Users can export or delete their data at any time.
