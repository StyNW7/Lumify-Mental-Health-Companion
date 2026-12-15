# Lumify backend

A stateless Go API (Go 1.27.1, standard `net/http`, PostgreSQL via pgx). It owns login (email +
password accounts, argon2id, cookie sessions), wellbeing records, conversations and the AI safety pipeline, guardian permissions,
support resources, data export/deletion, and Companion device pairing.

## Run

```bash
go run ./cmd/vercel     # http://127.0.0.1:8080, reads ../.env
```

On Vercel the same command is the `backend` service entrypoint and listens on `$PORT`.
Database migrations (`internal/store/migrations`) run automatically on the first request.

## How it stays simple on serverless

- No background workers: queued data jobs run on incoming requests, and the daily Vercel
  cron calls `/api/cron` (protected by `CRON_SECRET`) for retention clean-up.
- No in-memory state between requests: review drafts (encrypted), safety offers and export
  files are stored in PostgreSQL, so any number of instances can run.
- Public URL and allowed origin default to the Vercel production domain.

## Layout

| Path | Purpose |
| --- | --- |
| `cmd/vercel` | API server entrypoint |
| `cmd/admin` | Offline tools: `device-enroll`, `import` reviewed content/resources |
| `serverless` | Request entry, host defaults, opportunistic jobs, cron |
| `internal/app` | Wires every module into one HTTP handler |
| `internal/httpapi` | Routing and validation from `contract.json` (generated from `openapi.yaml`) |
| `internal/auth` | Sign-up, login, password reset/change, re-authentication, cookie sessions, CSRF |
| `internal/conversation` | Talk to Lumify (HTTP turns), review drafts |
| `internal/safety` | Assess → reply → check pipeline with reviewed fallbacks |
| `internal/wellbeing` | Mood, journal, toolkit content, preferences, memories |
| `internal/support` | Circle of Trust, guardian access, safety alerts |
| `internal/jobs` | Export and deletion jobs, retention |
| `internal/store` | Pool, migrations |
| `content` | Reviewed voice fallback pack, embedded in the binary |

## Tests

```bash
go vet ./... && go test ./...
LUMIFY_TEST_DATABASE_URL=postgres://user:pass@host/db go test ./...   # include database tests
```

## Admin

```bash
go run ./cmd/admin device-enroll --device-id UUID --secret-file ./device.secret
go run ./cmd/admin import --file ./reviewed-content.json --allowed-host example.org
```

Starter toolkit content and Indonesian support resources are seeded by migration
`008_starter_content.sql`; use `import` to replace or extend them.
