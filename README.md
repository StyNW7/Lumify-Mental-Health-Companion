# Lumify 

**Detect. Support. Grow.** Lumify is a digital wellbeing and mental health companion for early
support: a web app (Lumify App) and a huggable AIoT plush (Lumify Companion). It helps people
manage stress, screen habits and mood in a digital-first life: notice how they feel, find
support in the moment, and grow stronger over time, without judgment.

Built for **Techcomfest 2027 Web App · Sub-theme 3: Smart Lifestyle & Digital Wellbeing**,
aligned with **SDG 3 (target 3.4: promote mental health and well-being)**.

> Lumify is not a medical device, therapist or crisis service. It does not diagnose or
> treat. In an emergency in Indonesia, call **112** or **SEJIWA 119 ext. 8**.

## Features

| Detect | Support | Grow |
| --- | --- | --- |
| Mood check-in | Talk to Lumify (voice or text, AI, ID/EN) | Weekly insights & next steps |
| WHO-5 wellbeing check | Focus & mindful breaks (Pomodoro + breathing) | Mood patterns & trends |
| Digital balance check | Digital sunset (wind-down) | Daily digital micro-challenges |
| Private journal | Grounding & breathing toolkit | Circle of Trust |
| Session reflections | Daily motivation, SOS panic protocol | Professional support directory |

Also: a guardian view (consent-based wellbeing pulse and safety alerts), privacy controls
(export, delete), accessibility settings (larger text, high contrast, reduced motion), and
device pairing for the Lumify Companion. The whole interface switches between **Bahasa
Indonesia and English**, and between a **light and a dark theme**.

## Demo accounts (for judges)

Two linked demo accounts with a realistic month of data are created automatically and refreshed
every night. On the login page, one click signs you in.

| Account | Email | Password | Role |
| --- | --- | --- | --- |
| Nadia | `nadia@lumify.id` | `LumifyDemo2027` | User (university student) |
| Ratna | `ratna@lumify.id` | `LumifyDemo2027` | Guardian (Nadia's mother) |

Suggested tour: **Enter as Nadia** → Overview (weekly insights) → Wellbeing Check → Focus &
Breaks → Talk to Lumify → switch to **the guardian view** from the demo banner → Ratna sees only
what Nadia shared. Password change and deletion are turned off on these shared accounts.

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Backend | Go 1.27 (`net/http`), one stateless server |
| Database | PostgreSQL (Neon) — migrations run automatically |
| Login | Built in: email + password (argon2id), cookie sessions + CSRF. No third-party login, no email |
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
# 2. API (reads ../.env automatically)
cd backend && go run ./cmd/vercel
# 3. Web app — new terminal
cd frontend && npm ci && npm run dev
```

Open <http://localhost:5174>, choose **Log in**, then **Enter as Nadia** (demo user) or
**Enter as Ratna** (demo guardian). You can also create your own account with **Get started**.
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
