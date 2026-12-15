# Lumify frontend on Vercel

The full free deployment (Vercel + Render + Neon + Auth0) is described in
[DEPLOYMENT.md](../../DEPLOYMENT.md). This folder only holds the helper that points
the Vercel rewrites at the API.

Vercel serves the frontend from `frontend/` and forwards `/v1` and `/health` to the
API before the SPA fallback. This keeps authentication cookies and CSRF requests on
the frontend origin.

Point the rewrites at your API origin (must be a stable public HTTPS origin):

```bash
LUMIFY_API_ORIGIN=https://lumify-api.onrender.com node deploy/vercel/configure.mjs
```

The command updates `frontend/vercel.json`, preserving the asset headers and SPA
fallback. Vercel rewrites do not carry WebSocket upgrades, so voice uses
`VITE_VOICE_ORIGIN` to connect to the API origin directly.
