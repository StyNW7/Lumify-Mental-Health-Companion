# Lumify

**Detect. Support. Grow.** Lumify (formerly SOBA) is a mental health companion for early
intervention: a huggable AIoT plush (Lumify Companion) and a web app (Lumify App).

- **Detect** — mood check-ins, a private journal and voice help people recognise how they feel.
- **Support** — Talk to Lumify, daily motivation, grounding/breathing and an SOS panic protocol.
- **Grow** — mood patterns, mindful content, Circle of Trust and professional recommendations.

It is not a medical device, therapist, or crisis service. Read
[Safety and privacy](docs/safety-and-privacy.md) before changing voice, safety, or personal-data code.

**Deploy for free, everything on Vercel (frontend + Go API) with Neon, Auth0 and Groq:**
see [DEPLOYMENT.md](DEPLOYMENT.md) (in Bahasa Indonesia), including how to obtain every key
and run everything locally without Docker.

The backend uses the Go 1.27.1 toolchain.

## Repository layout

- `api/index.go` + `go.mod` — the Vercel Go function; it serves the whole API
  through `backend/serverless`.
- `vercel.json` — one Vercel project: frontend build, API function, rewrites,
  daily cron and security headers.
- `backend/` — Go API, PostgreSQL migrations, speech and safety pipeline,
  support notifications, jobs, and offline admin tools.
- `frontend/` — client application. Its directory is independent of the
  backend build.
- `iot/` — firmware and host protocol tests. Hardware selection remains a
  release decision.
- `docs/` — architecture, provider contracts, operations, and safety rules.

## Implementation specification

The [complete implementation specification](docs/implementation/README.md)
links the technical design, Notion source evidence, frontend and backend
behavior, database rules, device protocol, operations, exact contracts, and
acceptance tests. Use it as the entry point before changing an implementation
or interface.

## Local backend

The local server mirrors the Vercel function exactly and reads `.env` itself
(no Docker needed). Point `DATABASE_URL` at a Neon branch or any PostgreSQL 17:

```bash
cd backend
go run ./cmd/vercel-local          # http://127.0.0.1:8080
curl http://127.0.0.1:8080/health/ready
```

Migrations run automatically on the first request. In serverless mode there are
no background workers: queued data jobs run on requests and from the daily
`/api/cron`; review drafts, safety offers and export objects live in PostgreSQL.

Optional, for self-hosting on a server: `go run ./cmd/api` is the long-running
API (with streaming WebSocket voice when `SPEECH_IN_BROWSER=false`), and
`docker compose up --build` runs it with PostgreSQL. Neither is used on Vercel.

## Offline administration

Admin commands use only PostgreSQL. They do not call identity, speech, or push
providers.

```bash
cd backend
go run ./cmd/admin device-enroll \
  --device-id 00000000-0000-4000-8000-000000000001 \
  --secret-file ./device-bootstrap.secret
```

The bootstrap secret is written once with mode `0600`. It is never printed or
logged. Treat it as a factory credential. Reviewed content and support-resource
records use a strict JSON import. Every resource URL must use HTTPS and its host
must be supplied with `--allowed-host`.

```bash
go run ./cmd/admin import \
  --file ./reviewed-content.json \
  --allowed-host support.example.org
```

The import format is documented in
[Runtime operations](docs/implementation/Runtime-Operations.md). Do not add
clinical or crisis wording to source code. Only an approved reviewer-owned
content file can enable the voice fallback path.

## Validation

```bash
python3 scripts/check_docs.py
cd backend && gofmt -l . && go vet ./... && go test -race ./...
cd ../iot/host_tests && cmake -S . -B build && cmake --build build && ctest --test-dir build --output-on-failure
```

The CI workflow also runs the API contract regeneration check against the
OpenAPI source, a PostgreSQL 17 service, backend race tests, and firmware host
tests.

See [Architecture](docs/architecture.md), [Speech pipeline](docs/speech-pipeline.md),
[Hardware](docs/hardware.md), and [Runtime operations](docs/implementation/Runtime-Operations.md)
for current boundaries and release gates.
