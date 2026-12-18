<div align="center">

<img src="images/lumify-logo.png" alt="Lumify logo" width="112" />

# Lumify

### A mental health companion for a digital-first life

**Detect. Support. Grow.**

Lumify helps you notice how you feel early, stays with you when the day gets heavy,<br/>
and helps you build healthier digital habits. Without judgment.

<br/>

[![Live demo](https://img.shields.io/badge/Live_demo-lumify.id-D4954D?style=for-the-badge&logo=googlechrome&logoColor=white)](https://lumify.id)
[![Techcomfest 2027](https://img.shields.io/badge/Techcomfest_2027-Web_App-B8763A?style=for-the-badge)](#-techcomfest-2027-and-sdg-3)
[![SDG 3.4](https://img.shields.io/badge/SDG_3.4-Good_Health_%26_Well--being-4C9F38?style=for-the-badge)](#-impact-and-contribution)
[![Demo accounts](https://img.shields.io/badge/Demo_accounts-Nadia_%26_Ratna-523A28?style=for-the-badge)](#-try-it-in-3-minutes)

![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript_6-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Go](https://img.shields.io/badge/Go_1.27-00ADD8?style=flat-square&logo=go&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Groq](https://img.shields.io/badge/AI-Groq-F55036?style=flat-square)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![ESP32-S3](https://img.shields.io/badge/Companion-ESP32--S3-E7352C?style=flat-square&logo=espressif&logoColor=white)

[🇮🇩 Bahasa Indonesia](README.md) · **🇬🇧 English**

**[🌐 lumify.id](https://lumify.id)** · **[🎬 Try the demo](#-try-it-in-3-minutes)** · **[✨ Features](#-features)** · **[🧩 Architecture](#-architecture)** · **[💻 Run locally](#-running-locally)** · **[🚀 Deploy guide](DEPLOYMENT.md)**

<br/>

<img src="images/mockup/01-lumify-semua-perangkat.webp" alt="Lumify on desktop, laptop, tablet and phone" width="100%" />

</div>

> *"How do we create a safe space where anyone can cry and talk without the slightest fear of being judged, and instead feel heard and supported?"*
>
> That question is where Lumify began.

<sub>The interface is fully bilingual. The images in this README show the Bahasa Indonesia version, because the app was built for Indonesian users first.</sub>

---

## 📑 Contents

[About](#-about-lumify) · [Techcomfest 2027](#-techcomfest-2027-and-sdg-3) · [Problem](#-the-problem) · [Solution](#-the-solution) · [How it works](#-how-lumify-works) · [Features](#-features) · [Showcase](#-showcase) · [Try it](#-try-it-in-3-minutes) · [Architecture](#-architecture) · [Safety and privacy](#-safety-and-privacy) · [Impact](#-impact-and-contribution) · [Tech stack](#-tech-stack) · [Run locally](#-running-locally) · [Deploy](#-deploy) · [Structure](#-repository-structure) · [Tests](#-tests) · [Limitations](#-limitations) · [Team](#-team)

---

## 🧸 About Lumify

Notifications that never stop. Deadlines that keep piling up. Scrolling until 2 a.m. that somehow feels normal. Many young Indonesians are tired and anxious in a life that is always online, but they stay quiet because they are afraid of being called weak.

**Lumify** is a mental health companion for early detection and early support. It comes in two forms:

- **Lumify App**, a web app that runs on desktops, laptops, tablets and phones. This is the main product and it works fully on its own.
- **Lumify Companion**, a huggable AIoT teddy bear you can talk to. It is optional and still a prototype.

**Try it live at [lumify.id](https://lumify.id).** Sign in with one click as a demo account, no sign-up needed.

Lumify answers three simple questions:

> **"How do I really feel?"** · **"What can help me right now?"** · **"How do I make tomorrow better?"**

| | |
| --- | --- |
| 🎯 **Who it is for** | Teenagers, university students, young workers, people with disabilities, and the families who want to support them |
| 🧭 **How it works** | One simple framework: **Detect**, **Support**, **Grow** |
| 🤝 **What makes it different** | It listens before it suggests. When something sounds serious, Lumify points you to people, not to more AI |
| 🔒 **Private from the start** | Chat transcripts are not stored. Guardians only see patterns you allow, never your journal or your conversations |
| ♿ **Built for everyone** | Voice mode, larger text, high contrast, reduced motion, two languages, light and dark themes |

> [!IMPORTANT]
> Lumify is early support. It is **not** a medical device, a therapist or a crisis service. It does not diagnose or treat. In an emergency in Indonesia, call **112** or **SEJIWA 119 ext. 8**.

---

## 🏆 Techcomfest 2027 and SDG 3

| | |
| --- | --- |
| **Competition** | Techcomfest 2027 · **Web App** category |
| **Sub-theme** | Smart Lifestyle & Digital Wellbeing |
| **Focus** | Web solutions for a balanced digital life: managing stress, staying productive, and caring for mental health while technology moves fast |
| **Main SDG** | **SDG 3.4** Promote mental health and well-being |
| **Supporting SDGs** | **SDG 4** Quality education (mental health literacy) · **SDG 10** Reduced inequalities (free, inclusive, easy to access) |
| **Website** | [lumify.id](https://lumify.id) |
| **Team** | UREEKA VJS · BINUS University |

---

## 📊 The problem

**1 in 3 Indonesian teenagers** had a mental health problem in the past year. Out of every hundred who struggle, **only about three** ever reach a professional. Everyone else carries it alone.

<img src="images/readme/01-fakta-kesehatan-mental.webp" alt="Mental health facts for young Indonesians" width="100%" />

| Data | What it means |
| --- | --- |
| **2.6%** of teenagers with a mental health problem ever reach professional services | The other 97.4% never get help |
| **363,362** teenagers showed symptoms of depression in one national screening | And these are only the ones who were screened |
| **229 million** Indonesians are online, for **7 hours 22 minutes** a day on average | Our lives are digital, so help needs to be there too |
| **40%** of people with disabilities experience a mental health problem | Yet most apps are built for only one kind of user |
| **Rp300,000 to Rp1,000,000** for a single session with a psychologist | Out of reach for most students and young workers |
| **12 billion** workdays are lost every year to depression and anxiety | Wellbeing and productivity are the same problem |

<sub>Sources: I-NAMHS 2022 · Indonesian Ministry of Health free health check (CKG) 2025 · Indonesian Ministry of Health 2025 · APJII 2025 · DataReportal 2025 · PMC 2025 · WHO & ILO 2022</sub>

### It is not about being weak. It is about carrying everything alone.

Our phones connect us to everything except the help we need. Three things stand in the way:

1. **Always "on".** Notifications, deadlines and late-night scrolling leave no room to pause. Stress builds up before anyone notices.<br/>*"I know scrolling makes me anxious, but I can't stop at night."*
2. **Afraid to talk.** Stigma says struggling means you are weak or ungrateful. So people smile through the day and stay quiet.<br/>*"If I tell my parents, they'll just say I'm weak."*
3. **Help feels far away.** Therapy is expensive, meditation apps feel rigid, and very few are built for people with disabilities.<br/>*"Meditation apps get boring. I read, but I don't feel heard."*

<img src="images/readme/02-masalah.webp" alt="Three barriers and our survey results" width="100%" />

We did not stop at national data. We also surveyed **55 people** (38 Gen Z, 12 Millennials, 5 Gen X) and interviewed some of them in depth.

| What they experience | | What they need | |
| --- | --- | --- | --- |
| Struggle to find a safe space to talk | **94%** | Affordable | **95%** |
| Say cost stops them from getting help | **90%** | Private by design | **89%** |
| Have never used a professional service or app | **88%** | Interactive | **85%** |
| Fear social stigma | **82%** | Easy to use | **83%** |

### Meet Joy

Joy is 21, a university student with a part-time job, aiming for cum laude. From the outside her life looks fine. This is one ordinary day of hers, and what Lumify can do at each moment.

| Time | What Joy goes through | What Lumify does |
| --- | --- | --- |
| 07.00 | Wakes up to 43 notifications. The day starts with feeling behind | **A calm start:** a one-tap check-in and a daily motivation |
| 13.00 | Opens her laptop to study and loses an hour on her phone | **Focus without burnout:** a focus timer with real breaks |
| 19.00 | Tells her family she is tired. The answer: "You should be more grateful." | **A space without judgment:** talk to Lumify by voice or text |
| 23.00 | A psychologist is beyond her budget. Meditation apps feel like reading a manual | **Affordable, human help:** grounding, breathing and a professional support directory |
| 02.00 | Her chest feels tight. Everyone is asleep. She does not know who to call | **Someone, right now:** the SOS button, her Circle of Trust and emergency numbers |

---

## 💡 The solution

**Lumify: one companion, two forms.** An app for every device, and a bear you can hug. Use them together or on their own.

<img src="images/readme/03-solusi-lumify.webp" alt="Lumify App and Lumify Companion" width="100%" />

Every feature in Lumify follows one framework that is easy to remember:

| Pillar | Question | What Lumify does |
| --- | --- | --- |
| **01 Detect** | "How do I really feel?" | Mood check-ins, the WHO-5 wellbeing check, the digital balance check and a private journal help you notice stress early, in two minutes |
| **02 Support** | "What can help me right now?" | Talk to Lumify, the focus timer, grounding and breathing, digital sunset and the SOS button are there the moment you need them |
| **03 Grow** | "How do I make tomorrow better?" | Weekly insights, mood patterns, daily digital challenges, the Circle of Trust and a path to professional help |

**Lumify Companion** is a prototype AIoT teddy bear that brings the same pillars to life without a screen. Inside are an omnidirectional microphone, a small speaker, a calming haptic motor, a sensor camera with a privacy cover, and an IoT box built on the ESP32-S3. No Companion? The app still works fully on its own.

---

## 🔄 How Lumify works

Six simple steps that keep turning. Every check-in sharpens the picture, and every insight suggests one small next step. When something is too heavy for an app, Lumify says so, then helps you reach real people.

<img src="images/readme/05-alur-pengguna.webp" alt="Lumify user flow" width="100%" />

1. **You check in, talk, or hug.** Open the app or hug the Companion. No script needed.
2. **Lumify Detect.** Your mood, WHO-5 score and screen habits show how you are doing.
3. **Lumify Support.** A warm reply, a breathing exercise or a focus break, right away.
4. **Lumify Grow.** Weekly insights turn patterns into small habits.
5. **When you need more.** If it is too much for an app, Lumify tells you.
6. **Real people.** Your Circle of Trust, a professional, or emergency services.

---

## ✨ Features

<img src="images/readme/04-fitur-detect-support-grow.webp" alt="Fifteen Lumify features across three pillars" width="100%" />

### 🔍 Detect · Notice how you feel

| Feature | What it does |
| --- | --- |
| **Mood check-in** | Name your day in one tap, from great to rough. Every check-in plants a flower in your **mood garden** |
| **WHO-5 wellbeing check** | Five questions from the WHO with a clear score, so you can see change over time |
| **Digital balance check** | Shows how much your screen habits affect you |
| **Private journal** | Notes only you can read, with a calendar and a mood summary chart |
| **Session reflections** | A short summary of a conversation you choose to keep |

### 🤝 Support · Always by your side

| Feature | What it does |
| --- | --- |
| **Talk to Lumify** | A 24/7 companion by voice or text, in Bahasa Indonesia or English. Every AI reply goes through a safety check |
| **Focus timer** | Gentle 15/3, Classic 25/5, Deep work 50/10 or your own blocks, with rain or brown noise and screen-free breaks |
| **Digital sunset** | Reminds you when to start winding down, so the screen goes off before bedtime |
| **Grounding & breathing** | Breathe with me (4-4-6), 5-4-3-2-1 senses, a body scan and self-reflection. Every exercise fills your **honey jar** |
| **Daily motivation & SOS help** | A warm line every day, and an SOS button on every page with 112, SEJIWA 119 ext. 8, trusted people and your safety plan |

### 🌱 Grow · Stronger over time

| Feature | What it does |
| --- | --- |
| **Weekly insights** | This week's trend and one small next step, based on your own check-ins. Not a diagnosis |
| **Mood patterns & trends** | Charts, a calendar and the mood garden show your journey |
| **Daily digital challenge** | One small, healthy screen habit a day |
| **Circle of Trust** | Save the people you can reach on a hard day, and decide what each of them may see |
| **Professional support** | A step-by-step path to psychologists and counselors, plus a PDF wellbeing report you can bring to a session |

### 🧑‍🤝‍🧑 For guardians

Parents or guardians connect through an **invitation code**. They only see what the user allows: a wellbeing pulse, the weekly mood trend, safety alerts and the safety plan. They also get a **Guardian Guide** with conversation openers, quick warm messages and a weekly support plan. Support, without surveillance.

### 🌏 Shared spaces and more

| Feature | What it does |
| --- | --- |
| **MoodMap Indonesia** | Indonesia's "emotional weather" from anonymous check-ins per city. Cities with fewer than 20 check-ins are hidden |
| **Community** | A safe space to share stories anonymously, with safe space guidelines |
| **Learn** | Short articles on mental health basics, stress, anxiety and more |
| **Lumify Companion** | Pair the Companion with a QR code and see its status |
| **Personalization** | Set Lumify's personality and the memories it may use in Personal mode |
| **Privacy** | See, export and delete your data at any time |
| **Accessibility** | Larger text, high contrast, reduced motion, voice mode, two languages, light and dark themes |
| **Quick search** | Press `Ctrl K` to open any feature |

---

## 📱 Showcase

Every image below uses **real screenshots** of the running Lumify app, signed in with the demo accounts.

**Daily overview.** One page for today: daily motivation, this week's seven check-in dots, and the next small step.

<img src="images/mockup/02-ringkasan-harian.webp" alt="Lumify daily overview" width="100%" />

**Journal & check-in.** Every feeling grows something. Check-ins plant flowers in the mood garden, and the journal stays private.

<img src="images/mockup/03-jurnal-dan-taman-mood.webp" alt="Journal, check-in and mood garden" width="100%" />

**Talk to Lumify.** A companion that listens first, by voice or text.

<img src="images/mockup/04-ngobrol-dengan-lumify.webp" alt="Talk to Lumify" width="100%" />

**Focus timer & digital sunset.** Productive, without burning out.

<img src="images/mockup/05-timer-fokus-digital-sunset.webp" alt="Focus timer and digital sunset" width="100%" />

**Grounding & breathing.** Calm in one minute, guided step by step.

<img src="images/mockup/06-grounding-dan-napas.webp" alt="Grounding and breathing exercises" width="100%" />

**MoodMap Indonesia.** Indonesia's emotional weather, from anonymous check-ins per city.

<img src="images/mockup/07-moodmap-indonesia.webp" alt="MoodMap Indonesia" width="100%" />

**SOS help.** Help in one tap: emergency numbers, a safety plan and the Circle of Trust.

<img src="images/mockup/08-bantuan-sos.webp" alt="SOS help, safety plan and Circle of Trust" width="100%" />

**Guardian view.** Ratna sees how Nadia is doing, only as far as Nadia allows.

<img src="images/mockup/09-tampilan-pendamping.webp" alt="Guardian view" width="100%" />

**Themes, languages and accessibility.** Easy on the eyes, for everyone.

<img src="images/mockup/10-tema-bahasa-aksesibilitas.webp" alt="Light and dark themes, two languages, accessibility" width="100%" />

---

## 🎬 Try it in 3 minutes

Open **[lumify.id](https://lumify.id)**. Lumify comes with **two linked demo accounts** and a realistic month of data. On the **Log in** page, one click signs you in.

| Account | Email | Password | Role |
| --- | --- | --- | --- |
| **Nadia** | `nadia@lumify.id` | `LumifyDemo2027` | User, a university student just out of a heavy exam season |
| **Ratna** | `ratna@lumify.id` | `LumifyDemo2027` | Guardian, Nadia's mother |

1. Open **Log in** and click **Enter as Nadia**.
2. **Overview:** see the daily motivation, this week's check-in dots and the weekly insights.
3. **Journal & Check-in:** take the WHO-5 check, then scroll down to the mood garden.
4. **Focus timer:** pick Classic 25/5, turn on rain sounds and start.
5. **Grounding & Breathing:** open *Breathe with me* and follow the circle for one minute.
6. **Talk to Lumify:** type *"I'm overwhelmed by deadlines"* or tap the microphone.
7. **SOS help:** look at the emergency numbers, the breathing exercise and Nadia's safety plan.
8. Click **See the guardian view (Ratna)** in the top banner. Now you see things from Nadia's mother's side, only as far as Nadia shares.

The demo data refreshes every night, so it always looks current. Password changes and account deletion are turned off for both accounts.

---

## 🧩 Architecture

<img src="images/readme/06-arsitektur-sistem.webp" alt="Lumify system architecture" width="100%" />

Lumify runs as **one Vercel project with two services**. Every part has a free tier.

- **Frontend** (`frontend/`). React 19, TypeScript, Vite and Tailwind CSS. It holds the landing page, the user dashboard and the guardian dashboard. Speech recognition and playback run in the browser.
- **Backend** (`backend/`). One stateless Go server on `net/http`. It is split into `auth`, `wellbeing`, `conversation`, `safety`, `support`, `devices`, `jobs` and `store`.
- **Database.** PostgreSQL on Neon. Migrations run automatically when the server starts, including starter content such as grounding exercises, a parents' guide and a directory of Indonesian professional services.
- **AI.** A Groq text model that always sits behind a **safety pipeline**. Gemini, OpenRouter and OpenAI can be used instead.
- **Our own login.** Email and password (argon2id), cookie sessions with CSRF tokens. No third-party login and no email.
- **Lumify Companion** (`iot/`). Reference ESP-IDF firmware for the ESP32-S3 with secure BLE provisioning, audio over encrypted WebSocket, a physical mute button and signed OTA updates.

`vercel.json` routes `/` to the frontend and `/v1`, `/health` and `/api` to the backend. `backend/openapi.yaml` is the source of truth for every route and type.

---

## 🔒 Safety and privacy

**AI has to know its limits. Your story stays yours.**

<img src="images/readme/07-privasi-dan-keselamatan.webp" alt="Lumify safety and privacy principles" width="100%" />

- **Support, never diagnosis.** Lumify does not label conditions, does not prescribe, and does not replace professionals.
- **Every AI reply is checked.** The model must answer in a structured format, and the server validates the answer again before showing it. If the AI cannot assess a message, Lumify shows a reviewed safety message instead of guessing.
- **Serious signals lead to people.** Lumify helps you reach trusted people, professionals or emergency services, without sharing what you said.
- **Private by default.** Chat transcripts and raw audio are not stored. Only the reflections you choose are saved. Sensitive data is encrypted at rest.
- **Guardians see patterns, not stories.** Every permission starts off and can be revoked at any time. Journals, conversations and WHO-5 answers are never visible to guardians.
- **Your data, your control.** See, export and delete your data at any time. It is never sold to advertisers.

---

## 🌱 Impact and contribution

**A healthier digital life for Indonesia Emas 2045.** Our goal is one million people helped early, before stress turns into crisis.

<img src="images/readme/08-dampak-dan-kontribusi.webp" alt="Lumify impact, targets and roadmap" width="100%" />

**Path to impact:** people check in and pause every day → stress is noticed earlier → help is sought sooner → a healthier, more productive generation.

| Target | Measure |
| --- | --- |
| **1 million** | First users, the goal of the national launch plan |
| **24/7** | A companion to talk to, day and night, by voice or text |
| **1 tap** | Distance to crisis help from any page |
| **0** | Data shared without permission |
| **2 languages** | Bahasa Indonesia and English |
| **WHO-5** | A validated wellbeing index to measure change |

| For | Contribution |
| --- | --- |
| **Young people** | A safe space without stigma, any time, in their own language |
| **Families & guardians** | Peace of mind that still respects consent |
| **Campuses, workplaces & clinics** | Earlier, better prepared referrals |
| **Indonesia** | Less of the Rp100 trillion lost each year to depression (WHO, 2025) |

**Roadmap**

| Phase | Year | Plan |
| --- | --- | --- |
| **1 · MVP foundation** | 2026 | Build the MVP · alpha pilot on campuses · iterate on feedback · partners & IP registration |
| **2 · National soft launch** | 2027 | Clinical validation · early commercial launch · mental health awareness campaign · B2B with campuses & workplaces |
| **3 · Gradual expansion** | 2028 | Full national launch · feature upgrades · schools & communities · prepare to go global |

The numbers above are **targets and plans**, not results we have already achieved.

---

## 🧰 Tech stack

| Part | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript 6, Vite 8, React Router 7, Tailwind CSS 3 |
| **UI & visuals** | Lucide, Recharts, Leaflet & React Leaflet (MoodMap), Lenis, jsPDF (PDF reports) |
| **Backend** | Go 1.27 (`net/http`), one stateless server, OpenAPI contract |
| **Database** | PostgreSQL (Neon), automatic migrations |
| **Login & security** | argon2id, cookie sessions + CSRF, encryption at rest, HMAC keys for cursors and the audit trail |
| **AI** | Groq (text model) behind a safety pipeline. Alternatives: Gemini, OpenRouter, OpenAI |
| **Voice** | Web Speech in the browser for speech-to-text and text-to-speech |
| **Companion** | ESP-IDF, ESP32-S3, I2S microphone and amplifier |
| **Hosting** | Vercel (frontend + backend), Neon |
| **Quality** | `go vet`, `go test`, `node --test`, oxlint |

---

## 💻 Running locally

Requirements: **Node.js 22.12+**, **Go 1.27.1** and a **PostgreSQL** database (a free Neon branch works).

```bash
git clone https://github.com/StyNW7/Lumify-Mental-Health-Companion.git
cd Lumify-Mental-Health-Companion
cp .env.example .env
```

Put your `DATABASE_URL` in `.env`, and generate the three secret keys with `openssl rand -base64 32`. Then run the API and the web app in two terminals:

```bash
# Terminal 1: API on http://127.0.0.1:8080 (reads ../.env automatically)
cd backend
go run ./cmd/vercel

# Terminal 2: web app on http://localhost:5174
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5174>, choose **Log in**, then **Enter as Nadia** or **Enter as Ratna**. The demo accounts are created automatically the first time the API runs. You can also create your own account with **Get started**.

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL or Neon connection string |
| `DATA_ENCRYPTION_KEY` | Yes | 32 random bytes (base64), encrypts sensitive data |
| `CURSOR_HMAC_KEY` · `AUDIT_HMAC_KEY` | Yes | 32 random bytes (base64), for pagination cursors and the audit trail |
| `CRON_SECRET` | On Vercel | Protects the daily `/api/cron` call |
| `VOICE_ENABLED` · `TEXT_PROVIDER` · `GROQ_API_KEY` | For AI | Set `VOICE_ENABLED=true` and `GROQ_API_KEY` to try Talk to Lumify |
| `PUBLIC_BASE_URL` · `ALLOWED_WEB_ORIGINS` | Local | Default `http://localhost:5174`. On Vercel they follow the production domain |

Without an AI key everything else still works. Only Talk to Lumify stays off.

---

## 🚀 Deploy

The production version of Lumify runs at **[lumify.id](https://lumify.id)**. Lumify deploys as one **Vercel** project with two services (`frontend` and `backend`) and a **Neon** database through the Vercel integration.

1. Import the repository into Vercel and leave **Root Directory** empty. Vercel reads `vercel.json` and finds both services.
2. Add a Neon database from **Storage**. `DATABASE_URL` is filled in for you.
3. Add the secret keys, `CRON_SECRET`, `GROQ_API_KEY` and `VOICE_ENABLED=true` under **Environment Variables**, then redeploy.

The full guide, with verification and troubleshooting, is in **[DEPLOYMENT.md](DEPLOYMENT.md)** (Bahasa Indonesia).

---

## 📁 Repository structure

```text
.
├── frontend/              # React web app
│   ├── public/            # Logo, bear mascot, Companion images
│   └── src/
│       ├── pages/         # public, auth, user, guardian, connected
│       ├── components/    # landing, dashboard, focus, voice, ui and more
│       ├── api/           # API client and types from OpenAPI
│       ├── content/       # Articles, community, MoodMap, guardian guide
│       └── i18n/          # Bahasa Indonesia and English
├── backend/
│   ├── cmd/vercel/        # Server entrypoint (Vercel and local)
│   ├── cmd/admin/         # Offline tools: enroll a Companion, import content
│   ├── serverless/        # Stateless request handling, cron, Vercel defaults
│   ├── internal/          # auth, wellbeing, conversation, safety, support, devices, jobs, store
│   ├── content/           # Reviewed safety message pack
│   └── openapi.yaml       # API contract
├── iot/                   # Lumify Companion firmware (ESP32-S3, optional)
├── images/                # Logo, mockups and README images
├── DEPLOYMENT.md          # Deploy guide (Bahasa Indonesia)
├── README.md              # Bahasa Indonesia
├── README.en.md           # English
└── vercel.json            # Two Vercel services: frontend and backend
```

---

## ✅ Tests

```bash
# Backend
cd backend
go vet ./...
go test ./...

# Frontend
cd frontend
npm test
npm run lint
npm run build
```

Database tests run when `LUMIFY_TEST_DATABASE_URL` points at an empty PostgreSQL database. The Companion firmware has its own tests in `iot/host_tests` that run on a normal computer.

**Changing the API.** Edit `backend/openapi.yaml`, then regenerate the contract:

```bash
python backend/scripts/generate_contract.py   # backend route contract
cd frontend && npm run api:types              # frontend TypeScript types
```

---

## 🚧 Limitations

We want to be honest about what is not finished yet.

- **Lumify is not a medical device.** WHO-5 scores, mood patterns and weekly insights are for reflection, not diagnosis.
- **MoodMap data is still simulated.** The numbers follow the same rules until enough people choose to share their check-ins.
- **Lumify Companion is still a prototype.** The firmware is a reference build. The final PCB, battery and enclosure are not decided yet, and the audio pipeline refuses to start until a reviewed board mapping is supplied.
- **Talk to Lumify needs an AI key.** Speech recognition also depends on browser support.
- **Our survey is still small** (55 respondents). Clinical validation is planned for the next phase.

---

## 🙌 Team

**UREEKA VJS** · BINUS University

| Name | Institution |
| --- | --- |
| [Stanley Nathanael Wijaya](https://github.com/StyNW7) | BINUS University |
| Jennifer Gwen Tanadi | BINUS University |
| Vallerie Anne Jose | BINUS University |

---

## 📚 Attribution

**Open source:** React, React Router, Vite, TypeScript, Tailwind CSS, Lucide, Recharts, Leaflet, React Leaflet, Lenis, jsPDF, date-fns, clsx, tailwind-merge, oxlint, Go, ESP-IDF.

**Data and references:** I-NAMHS 2022, Indonesian Ministry of Health (CKG 2025), APJII 2025, DataReportal 2025, PMC 2025, WHO & ILO 2022, WHO 2025. The WHO-5 Well-Being Index by the World Health Organization. Map data © OpenStreetMap contributors.

---

<div align="center">

<img src="images/lumify-logo.png" alt="Lumify" width="40" />

**Lumify: always online, never alone.**

**[🌐 lumify.id](https://lumify.id)**

<sub>Lumify is early support and <b>does not replace</b> psychologists, psychiatrists or emergency services.<br/>In an emergency in Indonesia, call <b>112</b> or <b>SEJIWA 119 ext. 8</b>.</sub>

<sub>Built for Techcomfest 2027 · Web App · Smart Lifestyle & Digital Wellbeing (SDG 3)</sub>

[⬆ Back to top](#lumify)

</div>
