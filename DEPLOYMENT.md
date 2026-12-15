# Panduan Deploy Lumify (Gratis)

Panduan ini membawa Lumify dari repository sampai **online dan bisa login** dengan layanan gratis.
Ikuti berurutan. Estimasi waktu: 45–60 menit.

## Arsitektur

```text
Browser ──► Vercel (frontend React, gratis)
               │  /v1/*  dan  /health/*  diteruskan (rewrite) ke ▼
               ▼
            Render (backend Go, Docker, gratis) ──► Neon (PostgreSQL, gratis)
               │
               ├─► Auth0 (login / OIDC, gratis)
               └─► Deepgram + Groq (voice, opsional, gratis/kredit)
```

Kenapa begini: cookie login dan CSRF tetap berada di domain Vercel, jadi frontend dan backend
terasa seperti satu website. Tidak ada secret backend yang masuk ke frontend.

| Layanan | Fungsi | Batas gratis yang perlu diketahui |
| --- | --- | --- |
| Vercel Hobby | Frontend | Cukup untuk proyek pribadi/non-komersial |
| Render Free | Backend API | Tidur setelah ±15 menit tanpa traffic; bangun ±30–60 detik |
| Neon Free | PostgreSQL | ±0,5 GB storage; compute ikut tidur saat tidak dipakai |
| Auth0 Free | Login (email/Google) | Puluhan ribu pengguna aktif/bulan |
| Deepgram | Speech-to-text (voice) | Kredit gratis saat daftar |
| Groq | AI teks (voice) | Free tier dengan rate limit |

> Saat API sedang "tidur", frontend otomatis mencoba ulang beberapa kali, jadi kunjungan pertama
> setelah lama tidak dipakai bisa butuh hingga ±1 menit. Itu normal di tier gratis.

## File environment yang sudah disiapkan

| File | Untuk | Di-commit? |
| --- | --- | --- |
| `.env` | Backend lokal (key acak sudah dibuat) | Tidak |
| `.env.production` | Nilai untuk Render (key acak produksi sudah dibuat) | Tidak |
| `frontend/.env.local` | Proxy Vite lokal | Tidak |
| `.env.example`, `frontend/.env.example` | Template | Ya |

**Simpan cadangan `DATA_ENCRYPTION_KEY` produksi di tempat aman** (mis. password manager).
Jika hilang, data terenkripsi di database tidak bisa dibaca lagi.

Butuh key baru? Jalankan `openssl rand -base64 32` (atau
`python -c "import secrets,base64;print(base64.b64encode(secrets.token_bytes(32)).decode())"`).

---

## Langkah 1 — Push ke GitHub

1. Buat repository baru di GitHub (mis. `Lumify`), boleh private.
2. Push branch `main` repository ini ke sana.
3. Pastikan `.env`, `.env.production`, dan `frontend/.env.local` **tidak** ikut ter-push
   (`git status` tidak boleh menampilkannya).

## Langkah 2 — Database: Neon

1. Daftar di <https://neon.tech> (bisa pakai akun GitHub).
2. **Create project** → nama `lumify`, Postgres versi **17**, region **AWS Asia Pacific (Singapore)**.
3. Buka **Dashboard → Connect**. Matikan opsi **Connection pooling** (pakai koneksi *direct*,
   karena backend memakai advisory lock dan migrasi).
4. Salin connection string, bentuknya:
   `postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`
5. Tempel ke `DATABASE_URL` di `.env.production`.

Tabel dibuat otomatis: API menjalankan migrasi saat start.

## Langkah 3 — Login: Auth0

1. Daftar di <https://auth0.com> → buat tenant (region terdekat).
2. **Applications → Create Application** → nama `Lumify` → tipe **Regular Web Applications**.
3. Di tab **Settings** catat:
   - **Domain** → `OIDC_ISSUER=https://DOMAIN/` (pakai `https://` dan **akhiri dengan `/`**)
   - **Client ID** → `OIDC_CLIENT_ID`
   - **Client Secret** → `OIDC_CLIENT_SECRET`
4. Isi kolom berikut (ganti `<your-app>` dengan domain Vercel Anda dari Langkah 5;
   boleh diisi sekarang lalu diperbarui):
   - **Allowed Callback URLs**: `https://<your-app>.vercel.app/v1/auth/callback`
   - **Allowed Logout URLs**: `https://<your-app>.vercel.app`
   - **Allowed Web Origins**: `https://<your-app>.vercel.app`
   - Untuk tes lokal dengan Auth0, tambahkan juga `http://localhost:5174/v1/auth/callback`.
5. **Save Changes**. Login Google/email bisa diatur di **Authentication → Social / Database**.

## Langkah 4 — Backend: Render

1. Daftar di <https://render.com> dengan akun GitHub.
2. **New → Blueprint** → pilih repository Lumify. Render membaca `render.yaml`
   (service `lumify-api`, plan Free, region Singapore, Docker).
3. Render meminta nilai yang bertanda `sync: false`. Salin dari `.env.production`:
   `DATABASE_URL`, `PUBLIC_BASE_URL`, `ALLOWED_WEB_ORIGINS`, `OIDC_ISSUER`, `OIDC_CLIENT_ID`,
   `OIDC_CLIENT_SECRET`, `OIDC_REDIRECT_URI`, `DATA_ENCRYPTION_KEY`, `CURSOR_HMAC_KEY`,
   `AUDIT_HMAC_KEY`. `DEEPGRAM_API_KEY` dan `GROQ_API_KEY` boleh dikosongkan dulu.
4. **Apply**. Tunggu build selesai (±5–10 menit pertama kali).
5. Catat URL service, mis. `https://lumify-api.onrender.com`. Cek:
   `https://lumify-api.onrender.com/health/ready` harus membalas JSON status `ok`.

> Jika nama `lumify-api` sudah dipakai orang lain, Render memberi akhiran
> (mis. `lumify-api-abcd.onrender.com`). Pakai URL itu di Langkah 5.

## Langkah 5 — Frontend: Vercel

1. Jika URL Render Anda **bukan** `https://lumify-api.onrender.com`, perbarui rewrite:
   ```bash
   LUMIFY_API_ORIGIN=https://URL-RENDER-ANDA node deploy/vercel/configure.mjs
   git commit -am "chore: point Vercel to the Render API" && git push
   ```
2. Daftar di <https://vercel.com> dengan GitHub → **Add New → Project** → pilih repo Lumify.
3. **Root Directory**: `frontend`. Framework terdeteksi **Vite**. Node.js 22 atau 24.
4. (Opsional, untuk voice) **Environment Variables**:
   `VITE_VOICE_ORIGIN=https://lumify-api.onrender.com` — WebSocket voice langsung ke Render,
   karena rewrite Vercel tidak meneruskan WebSocket.
5. **Deploy**. Catat domain produksi, mis. `https://lumify-xyz.vercel.app`.

## Langkah 6 — Sambungkan semuanya

1. Di **Render → lumify-api → Environment**, pastikan memakai domain Vercel yang tepat:
   - `PUBLIC_BASE_URL=https://lumify-xyz.vercel.app`
   - `ALLOWED_WEB_ORIGINS=https://lumify-xyz.vercel.app`
   - `OIDC_REDIRECT_URI=https://lumify-xyz.vercel.app/v1/auth/callback`
   Simpan → Render redeploy otomatis.
2. Di **Auth0**, samakan Allowed Callback/Logout/Web Origins dengan domain yang sama.
3. Gunakan **domain produksi** Vercel. URL *preview* Vercel (yang berisi hash) tidak akan
   bisa login karena tidak terdaftar sebagai origin.

## Langkah 7 — Verifikasi

| Cek | Hasil yang benar |
| --- | --- |
| `https://DOMAIN-VERCEL/health/ready` | JSON (bukan halaman HTML) |
| `https://DOMAIN-VERCEL/v1/me` | JSON error 401 saat belum login |
| Klik **Get Started → Log in** | Diarahkan ke Auth0, lalu kembali ke onboarding |
| Isi mood check-in, reload | Data masih ada |
| Settings → logout | Kembali ke halaman publik |

## Langkah 8 (opsional) — Aktifkan Voice "Talk to Lumify"

Konfigurasi gratis yang didukung: **Deepgram** (dengar) + **Groq** (berpikir) + **suara browser** (bicara).
Bahasa voice saat ini: Inggris (en-US).

1. **Deepgram**: daftar di <https://console.deepgram.com> → **API Keys → Create** → salin ke
   `DEEPGRAM_API_KEY`.
2. **Groq**: daftar di <https://console.groq.com> → **API Keys → Create** → salin ke `GROQ_API_KEY`.
3. Di Render set `VOICE_ENABLED=true` (nilai lain sudah di `render.yaml`).
4. Pastikan `VITE_VOICE_ORIGIN` di Vercel sudah diisi (Langkah 5.4) lalu redeploy frontend.

Alternatif: `TEXT_PROVIDER=gemini` + `GEMINI_API_KEY` dari <https://aistudio.google.com/apikey>.
Provider lain (OpenAI, ElevenLabs, Azure) dijelaskan di
[Voice provider setup](docs/implementation/Voice-Provider-Setup.md).

---

## Menjalankan secara lokal

Butuh: Node.js ≥ 22.12, Go 1.27.1, PostgreSQL 17 (atau Docker).

```bash
# 1) Database (Docker)
docker compose up -d postgres

# 2) Login uji lokal (tanpa akun asli) — terminal terpisah
cd frontend && LUMIFY_TEST_OIDC=true node tests/oidc-provider.mjs

# 3) API — terminal terpisah (memuat .env yang sudah dibuat)
cd backend && set -a && . ../.env && set +a && go run ./cmd/api

# 4) Frontend — terminal terpisah
cd frontend && npm ci && npm run dev
```

Buka <http://localhost:5174> → **Log In** → pilih *Sign in as test user*.

Tanpa Docker? Pasang PostgreSQL 17, buat user/database `lumify` dengan password dari `.env`
(`POSTGRES_PASSWORD`) di port `55432`, atau ubah `DATABASE_URL` di `.env` (mis. ke Neon).

## Troubleshooting

| Gejala | Penyebab & solusi |
| --- | --- |
| `/health/ready` di Vercel membalas HTML | Rewrite belum menunjuk ke Render. Jalankan `configure.mjs` (Langkah 5.1). |
| Login error `redirect_uri` / callback mismatch | Callback di Auth0 harus sama persis dengan `OIDC_REDIRECT_URI`. |
| Error 403 "Origin is not allowed" | `ALLOWED_WEB_ORIGINS` harus sama persis dengan domain Vercel (tanpa `/` di akhir). |
| Render gagal start: `production OIDC endpoints require HTTPS` | `OIDC_ISSUER` dan `OIDC_REDIRECT_URI` harus `https://`. |
| `DATA_ENCRYPTION_KEY must contain 32 base64-encoded bytes` | Key salah salin. Salin ulang utuh dari `.env.production`. |
| Lambat sekali di akses pertama | API Render sedang bangun dari tidur. Tunggu ±1 menit. |
| Voice: "voice requires selected provider credentials" | `VOICE_ENABLED=true` tapi key Deepgram/Groq kosong. |

## Catatan keamanan

- Jangan pernah menaruh secret backend di variabel `VITE_*` (semuanya terlihat di browser).
- Ganti key segera jika `.env` atau `.env.production` pernah ter-commit/terbagi.
- Folder ekspor data (`/app/private-data`) di Render free bersifat sementara; file ekspor
  bisa hilang saat redeploy. Unduh ekspor segera setelah dibuat.
