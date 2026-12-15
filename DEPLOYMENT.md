# Panduan Deploy Lumify (Gratis, Semua di Vercel)

Frontend **dan** backend Lumify berjalan di **satu project Vercel**. Tidak perlu Render,
tidak perlu Docker, dan tidak ada server yang "tidur" ±1 menit.

Estimasi waktu: ±30–45 menit. Ikuti berurutan.

## Arsitektur

```text
Browser ──► Vercel (1 project, 1 domain, gratis) — 2 "services" di vercel.json
              ├─ service "frontend"  (frontend/, Vite)         ← semua path lain
              └─ service "backend"   (backend/, Go server)     ← /v1/*, /health/*, /api/*
                       ├─► Neon   — PostgreSQL gratis (dipasang lewat integrasi Vercel)
                       ├─► Auth0  — login gratis (email / Google)
                       └─► Groq   — AI gratis untuk "Talk to Lumify"
```

- **Suara**: speech-to-text dan text-to-speech memakai fitur bawaan browser (Chrome, Edge,
  Safari). Server hanya menerima teks, jadi tidak perlu key suara. Pengguna juga bisa mengetik.
- **Tanpa state di memori**: draft refleksi (terenkripsi), event keselamatan, dan file ekspor
  disimpan di PostgreSQL, sehingga semua instance function selalu konsisten.
- **Pekerjaan berkala**: job ekspor/hapus data diproses otomatis saat ada request, ditambah
  Vercel Cron harian (`/api/cron`) untuk pembersihan data kedaluwarsa.

| Layanan | Gratis | Catatan |
| --- | --- | --- |
| Vercel Hobby | Ya, tanpa kartu | Untuk penggunaan non-komersial (lomba termasuk) |
| Neon Free | Ya, tanpa kartu | ±0,5 GB; database "bangun" otomatis dalam ±1 detik |
| Auth0 Free | Ya, tanpa kartu | Login email dan Google |
| Groq Free | Ya, tanpa kartu | Ada batas request per menit; cukup untuk demo |

## File yang sudah disiapkan untuk Anda

| File | Isi | Di-commit? |
| --- | --- | --- |
| `.env.production` | Variabel untuk Vercel; key enkripsi & `CRON_SECRET` sudah dibuat acak | **Tidak** |
| `.env` | Untuk menjalankan lokal | **Tidak** |
| `vercel.json` | 2 services (`frontend`, `backend`), rewrite publik, cron, header keamanan | Ya |
| `backend/cmd/vercel/main.go` | Titik masuk service `backend` (listen di `$PORT`) | Ya |

**Simpan cadangan isi `.env.production`** (mis. di password manager). Jika
`DATA_ENCRYPTION_KEY` hilang, data terenkripsi tidak bisa dibaca lagi.

---

## Langkah 1 — Push ke GitHub

1. Buat repository GitHub (boleh private), lalu push branch `main`.
2. Pastikan `.env` dan `.env.production` **tidak** ikut (`git status` tidak menampilkannya).

## Langkah 2 — Buat project di Vercel

1. Masuk ke <https://vercel.com> dengan akun GitHub → **Add New → Project** → pilih repo Lumify.
2. **Root Directory: biarkan kosong (root repo).** Jangan pilih `frontend` atau `backend`.
3. Vercel membaca `vercel.json` dan mendeteksi **2 services**: `frontend` (Vite) dan
   `backend` (Go). Jangan ubah Build/Output Settings; semuanya diatur per service di
   `vercel.json`. Node.js: 22.x atau lebih baru.
4. Klik **Deploy**. Deploy pertama boleh "berhasil tapi belum bisa login"; itu normal karena
   variabel belum diisi.
5. Catat domain produksi Anda, mis. `https://lumify-xyz.vercel.app`
   (**Settings → Domains**).

## Langkah 3 — Database: Neon (lewat integrasi Vercel)

1. Di project Vercel: **Storage → Create Database → Neon (Serverless Postgres)** → *Continue*.
2. Region: **Singapore (ap-southeast-1)** → plan **Free** → *Create* → *Connect* ke project ini
   (centang environment **Production**).
3. Vercel otomatis menambahkan `DATABASE_URL` dan `DATABASE_URL_UNPOOLED`. Backend otomatis
   memakai koneksi *unpooled*, jadi tidak ada yang perlu disalin.

Tabel dibuat otomatis oleh backend saat request pertama (migrasi).

## Langkah 4 — Login: Auth0

1. Daftar di <https://auth0.com> → buat tenant.
2. **Applications → Create Application** → nama `Lumify` → **Regular Web Applications**.
3. Tab **Settings**, isi (ganti dengan domain Vercel Anda):
   - **Allowed Callback URLs**: `https://lumify-xyz.vercel.app/v1/auth/callback`
   - **Allowed Logout URLs**: `https://lumify-xyz.vercel.app`
   - **Allowed Web Origins**: `https://lumify-xyz.vercel.app`
4. **Save Changes**, lalu salin ke `.env.production`:
   - **Domain** → `OIDC_ISSUER=https://DOMAIN-ANDA/` (pakai `https://` dan **akhiri `/`**)
   - **Client ID** → `OIDC_CLIENT_ID`
   - **Client Secret** → `OIDC_CLIENT_SECRET`
5. (Opsional) **Authentication → Social → Google** untuk login dengan Google.

## Langkah 5 — Isi Environment Variables di Vercel

**Settings → Environment Variables** → Environment **Production** → tambahkan setiap baris dari
`.env.production`:

| Nama | Sumber |
| --- | --- |
| `DATA_ENCRYPTION_KEY`, `CURSOR_HMAC_KEY`, `AUDIT_HMAC_KEY` | Sudah dibuat di `.env.production` |
| `CRON_SECRET` | Sudah dibuat di `.env.production` |
| `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | Auth0 (Langkah 4) |
| `GROQ_API_KEY`, `VOICE_ENABLED=true` | Groq (Langkah 6) |

**Tidak perlu diisi**: `DATABASE_URL` (dari Neon), `PUBLIC_BASE_URL`, `ALLOWED_WEB_ORIGINS`, dan
`OIDC_REDIRECT_URI`. Ketiganya otomatis memakai domain produksi Vercel. Isi hanya jika Anda
memakai domain lain.

Setelah semua tersimpan: **Deployments → titik tiga pada deploy terbaru → Redeploy**.

## Langkah 6 — AI "Talk to Lumify": Groq

1. Daftar di <https://console.groq.com> → **API Keys → Create API Key** → salin.
2. Isi `GROQ_API_KEY` di Vercel, dan `VOICE_ENABLED=true`. Redeploy.

Alternatif: `TEXT_PROVIDER=gemini` + `GEMINI_API_KEY` (<https://aistudio.google.com/apikey>).

> Bahasa percakapan: Inggris (en-US), mengikuti *content pack* keselamatan yang sudah direview.
> Akun baru otomatis en-US. Untuk akun lama, halaman Talk menyediakan tombol
> **Switch to English**.

## Langkah 7 — Verifikasi

| Buka | Hasil yang benar |
| --- | --- |
| `https://DOMAIN/health/ready` | `{"status":"ok"}` (JSON, bukan halaman HTML) |
| `https://DOMAIN/v1/me` | JSON error 401 (karena belum login) |
| **Get Started → Log in** | Ke Auth0, lalu kembali ke onboarding Lumify |
| Mood check-in → reload | Data tetap ada |
| **Talk to Lumify** → ketik "Hi" | Lumify membalas, dan balasan dibacakan |
| **End & review** | Refleksi muncul di "Conversations to review" |
| **Need help now?** | Halaman SOS: 112, SEJIWA, napas, grounding |

## Sebelum juri menilai (checklist)

- [ ] Buka domain produksi, login, dan coba Talk to Lumify sekali.
- [ ] Pakai domain **produksi**; URL *preview* Vercel tidak terdaftar di Auth0.
- [ ] Cek kuota Groq di console (jangan dipakai untuk uji beban).
- [ ] Jangan ubah/rotasi `DATA_ENCRYPTION_KEY` setelah ada data.
- [ ] *Content pack* voice berlaku sampai **13 September 2027** (`ReviewExpires` di
      `backend/content/voice-fallback.en-US.json`). Perpanjang setelah direview ulang.

---

## Menjalankan di komputer sendiri (tanpa Docker)

Butuh: **Node.js ≥ 22.12** dan **Go 1.27.1**.

1. Isi `DATABASE_URL` di `.env` dengan connection string Neon. Paling mudah: buat branch
   `dev` di Neon (**Branches → Create branch**) supaya data lokal terpisah dari produksi.
2. Login uji lokal tanpa akun asli (terminal 1):
   ```bash
   cd frontend
   LUMIFY_TEST_OIDC=true node tests/oidc-provider.mjs
   ```
   PowerShell: `$env:LUMIFY_TEST_OIDC="true"; node tests/oidc-provider.mjs`
3. API, sama persis dengan yang berjalan di Vercel (terminal 2). `.env` dibaca otomatis:
   ```bash
   cd backend
   go run ./cmd/vercel
   ```
4. Frontend (terminal 3):
   ```bash
   cd frontend
   npm ci
   npm run dev
   ```
5. Buka <http://localhost:5174> → **Log In** → *Sign in as test user*.

Untuk mencoba Talk to Lumify secara lokal, isi `GROQ_API_KEY` dan `VOICE_ENABLED=true` di `.env`.

## Troubleshooting

| Gejala | Penyebab dan solusi |
| --- | --- |
| `/health/ready` membalas HTML | Request tidak sampai ke service `backend`. Pastikan Root Directory **kosong** dan `vercel.json` (dengan `services`) ada di root repo. |
| Build gagal: "No Go entrypoint found" | Pastikan `backend/cmd/vercel/main.go` ikut ter-push. |
| `/health/ready` membalas 503 | Database belum terhubung. Cek integrasi Neon (Langkah 3) lalu redeploy. |
| Error `redirect_uri` saat login | Callback di Auth0 harus sama persis dengan `https://DOMAIN/v1/auth/callback`. |
| Error 403 "Origin is not allowed" | Anda membuka URL preview atau domain lain. Pakai domain produksi, atau isi `PUBLIC_BASE_URL` dan `ALLOWED_WEB_ORIGINS`. |
| `DATA_ENCRYPTION_KEY must contain 32 base64-encoded bytes` | Key tersalin tidak utuh. Salin ulang dari `.env.production`. |
| Talk: "Lumify cannot reply right now" | `VOICE_ENABLED` belum `true`, `GROQ_API_KEY` kosong, atau kuota Groq habis. |
| Talk membalas pesan keselamatan untuk sapaan biasa | AI tidak bisa dihubungi (key salah atau limit). Ini perilaku aman yang disengaja: saat risiko tidak bisa dinilai, Lumify menampilkan pesan keselamatan. Perbaiki key Groq. |
| Tombol mikrofon tidak muncul | Browser tidak mendukung speech recognition (mis. Firefox). Ketik saja, atau gunakan Chrome/Edge/Safari. |
| Log error | Vercel → project → **Logs**. Setiap request tercatat dengan `request_id`. |

## Catatan teknis

- Service `backend`: `backend/cmd/vercel` (server Go yang listen di `$PORT`) → `backend/serverless`.
  Path asli diteruskan apa adanya (`/v1/me` tetap `/v1/me`), jadi tidak ada prefix yang perlu diubah.
- Tidak ada *service binding*: frontend memanggil API dari browser lewat path publik `/v1` di
  domain yang sama, dan backend tidak memanggil frontend.
- Koneksi database per instance dibatasi (maks 4, tanpa koneksi idle) agar hemat kuota Neon.
- Konten awal (toolkit grounding/napas/refleksi, panduan orang tua, dan daftar layanan
  profesional Indonesia) dibuat otomatis oleh migrasi `008_starter_content.sql`.
- Jangan pernah menaruh secret di variabel `VITE_*`; semuanya terlihat di browser.
