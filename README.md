# CareCompanion Studio

An educational healthcare communication training simulator for practicing calm, empathetic, consent-centered conversations with a fictional virtual resident.

> **Disclaimer:** CareCompanion Studio is an independent educational training prototype. Margaret is a fictional character. No real resident data or photographs are used. This application does **not** provide medical advice, clinical guidance, or professional certification.

## Problem & Solution

Caregivers and healthcare trainees often practice sensitive daily-care conversations (such as morning shower reluctance for residents living with memory loss) only on the job. CareCompanion Studio provides a safe, private rehearsal space where learners speak or type with Margaret—an AI-powered fictional resident who remembers prior turns, expresses dynamic emotions and nonverbal cues, and responds naturally to warmth, choice, refusal, or pressure—followed by an evidence-based educational reflection and downloadable PDF report.

## Key Features

- **Editorial Training Experience:** Warm ivory (`#F7F4EC`), deep forest green (`#173D34`), muted sage (`#A8B9A5`), charcoal (`#242B27`), and subtle terracotta (`#B97860`) identity pairing `Newsreader` serif headings with `Inter` UI typography.
- **Original Fictional Character & Room:** Custom inline SVG illustration of Margaret (82) in a sunlit residential care room with gentle breathing, blinking, head movement, and synchronized states (`calm`, `hesitant`, `reassured`, `uncomfortable`, `listening`, `speaking`).
- **Live Gemini AI Conversation:** Structured responses from `gemini-3.5-flash-lite` tracking conversation memory, emotional state, session stage (`greeting`, `rapport`, `morning_care`, `wrap_up`), consent status (`unknown`, `undecided`, `granted`, `refused`), and nonverbal cues.
- **Voice & Text Interaction:** Push-to-talk Web Speech API recognition (`en-US`), browser `SpeechSynthesis` playback with mute/replay/stop controls, unified state machine preventing overlapping speech or duplicate submissions, and full text-input fallback.
- **Consent & Safety Awareness:** Real-time detection of coercion, threats, inappropriate language, and repeated disregard for refusal—with trainer support guidance when needed. Respecting Margaret’s refusal is treated as a **successful care outcome**.
- **Evidence-Based AI Evaluation:** Post-session Gemini assessment across six categories (`Communication`, `Empathy & Active Listening`, `Consent & Autonomy`, `Dignity & Respect`, `Person-Centred Care`, `Safety Awareness`) with exact transcript-verified evidence quotes, prompt-injection defense (`<untrusted_transcript>`), insufficient-evidence handling, caching, and retry support.
- **Token Tracking & Transparent Cost Estimate:** Captures actual Gemini `usageMetadata` separately for conversation and evaluation. Uses optional verified pricing env vars and honestly displays **`Cost unavailable`** when pricing is unset.
- **Session Persistence & Deletion:** Atomic JSON file store (`SESSION_STORE_PATH`) with automatic stale-lock recovery, configurable expiration/retention cleanup, and explicit `DELETE /api/session/:sessionId` deletion from the Reflection page.
- **PDF Report Export:** Client-side, zero-dependency paginated PDF 1.4 export (`CareCompanion-Training-Report.pdf`).

## Technology Stack

- **Monorepo:** npm workspaces (`packages/frontend`, `packages/backend`)
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React, React Router
- **Backend:** Node.js 20+, Express, TypeScript, `@google/genai`, Zod, CORS
- **Testing & Quality:** Vitest, Testing Library, Supertest, ESLint (`--max-warnings 0`), strict `tsc`
- **Deployment Targets:** Vercel (frontend) & Render (backend)

## Architecture & Folder Structure

```text
CareCompanion-AI/
├── packages/
│   ├── frontend/                  # React + Vite + TypeScript SPA
│   │   ├── .env.example           # Optional VITE_API_BASE_URL for production
│   │   └── src/
│   │       ├── components/
│   │       │   ├── feedback/      # FeedbackEmptyState
│   │       │   ├── layout/        # Header, Footer, EndSessionModal, TrainerSupportModal
│   │       │   ├── simulation/    # MargaretRoomSceneEnhanced, VoiceControls, TranscriptPanel
│   │       │   └── ui/            # Button, Input, Card
│   │       ├── hooks/             # useSpeechRecognition, useTextToSpeech, useVoiceConversation
│   │       ├── pages/             # WelcomePage, SimulationPage, FeedbackPage
│   │       ├── services/          # Typed API client (env-configurable base URL)
│   │       ├── types/             # Shared frontend types
│   │       └── utils/             # cn.ts, pdfReport.ts
│   └── backend/                   # Express + TypeScript API
│       ├── .env.example           # Backend configuration template
│       └── src/
│           ├── config/            # Env validation, CORS allowlist, retention settings
│           ├── evaluation/        # Gemini evaluator & rule-based safety detector
│           ├── middleware/        # errorHandler, requestLogger
│           ├── routes/            # health.ts, session.ts
│           ├── services/          # margaret.ts (Gemini conversation client)
│           ├── session/           # Atomic JSON store, locks, token/cost tracking
│           └── index.ts           # Express app, security headers, CORS, limits
├── vercel.json                    # Vercel build + SPA rewrites + security headers
├── render.yaml                    # Render Node.js Blueprint configuration
└── package.json                   # Workspace scripts
```

## Local Installation

Requires **Node.js >= 22.0.0**.

```bash
npm install
```

Copy the backend environment template and add your Gemini API key:

```bash
cp packages/backend/.env.example packages/backend/.env
```

On Windows PowerShell:

```powershell
Copy-Item packages/backend/.env.example packages/backend/.env
```

Start both frontend (`http://localhost:5173`) and backend (`http://localhost:3001`):

```bash
npm run dev
```

Or run individually:

```bash
npm run dev:frontend
npm run dev:backend
```

> **Note:** `packages/backend` runs `tsx watch --exclude "data/**" --exclude "**/*.tmp" src/index.ts` so writing `data/sessions.json` never restarts the server mid-request.

## Environment Variables

### Backend (`packages/backend/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `3001` | HTTP server port |
| `NODE_ENV` | No | `development` | `development` or `production` (`trust proxy` enabled in production) |
| `FRONTEND_URL` | Yes (prod) | `http://localhost:5173` | Comma-separated CORS origin allowlist |
| `GEMINI_API_KEY` | Yes | — | Google AI Studio / Gemini API key (server-side only) |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model name |
| `GEMINI_TIMEOUT_MS` | No | `15000` | Request timeout floor (evaluation uses at least `30000` ms) |
| `GEMINI_MAX_RETRIES` | No | `2` | Bounded retries for transient errors only (`429`, `503`, timeouts) |
| `GEMINI_INPUT_PRICE_PER_MILLION_USD` | No | unset | Optional verified input price (USD / 1M tokens) |
| `GEMINI_OUTPUT_PRICE_PER_MILLION_USD` | No | unset | Optional verified output price (USD / 1M tokens) |
| `SESSION_STORE_PATH` | No | `./data/sessions.json` | JSON store file path (relative to `packages/backend` or absolute) |
| `MAX_SESSION_DURATION_MINUTES` | No | `30` | Maximum intended session duration |
| `MAX_SESSION_MESSAGES` | No | `50` | Maximum messages per session |
| `SESSION_TTL_MINUTES` | No | `60` | Idle minutes before active sessions expire |
| `SESSION_RETENTION_HOURS` | No | `24` | Hours after last activity before expired sessions are purged |
| `RATE_LIMIT_WINDOW_MS` | No | `60000` | Rate limit window in ms |
| `RATE_LIMIT_MAX_REQUESTS` | No | `30` | Max requests per IP per window |

### Frontend (`packages/frontend/.env` / Vercel)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_BASE_URL` | Prod only | empty (uses `/api` Vite proxy) | Deployed backend origin **without** trailing `/api` (e.g. `https://carecompanion-studio-backend.onrender.com`) |

## Gemini Configuration & Cost Notes

- Keep `GEMINI_API_KEY` strictly in backend environment variables—never in frontend env vars or Git.
- On the Gemini Developer API, pricing depends on both **model** and **billing tier** (e.g., Free Tier vs Paid Tier). Leave `GEMINI_INPUT_PRICE_PER_MILLION_USD` and `GEMINI_OUTPUT_PRICE_PER_MILLION_USD` unset if your exact billing tier pricing is not verified; the UI will honestly display **`Cost unavailable`**.
- When configured, displayed costs are **estimates** calculated from actual API `usageMetadata` tokens and are explicitly distinguished from actual billed amounts.

## Voice Compatibility & Character Animation

- **Speech-to-Text (STT):** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, `en-US`, push-to-talk). Best supported in Chrome and Edge; HTTPS is required in production. Unsupported browsers fall back smoothly to text input.
- **Text-to-Speech (TTS):** Browser `window.speechSynthesis`. Selects a gentle English voice from available OS/browser voices (quality varies; an elderly-sounding voice is not guaranteed).
- **Lip/Mouth Animation:** Because browser `SpeechSynthesis` does not expose a raw audio stream for amplitude analysis, mouth movement is **approximately synchronized** using speech start, `onBoundary` events (where supported), and end events—not phoneme-level or amplitude-based lip-sync.
- **Audio Privacy:** Raw microphone audio is never stored by CareCompanion Studio. **Browser speech recognition may transmit audio to external speech services operated by your browser vendor.**

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Basic server status, uptime, environment |
| `GET` | `/api/health/ready` | AI service readiness (`not_configured`, `configured`, `connected`, `error`) |
| `GET` | `/api/health/live` | Liveness probe for hosting platforms |
| `POST` | `/api/session` | Create a new training session |
| `GET` | `/api/session/:sessionId` | Retrieve session metadata, transcript, token usage, and evaluation |
| `POST` | `/api/session/:sessionId/message` | Send a learner turn and receive Margaret’s structured Gemini reply |
| `POST` | `/api/session/:sessionId/end` | Finalize an active session |
| `POST` | `/api/session/:sessionId/evaluate` | Generate (or return cached) evaluation (`?retry=true` forces retry) |
| `GET` | `/api/session/:sessionId/evaluation` | Retrieve cached evaluation report |
| `DELETE` | `/api/session/:sessionId` | Delete a stored session record (`409` if evaluation is in progress) |

## Evaluation Methodology

1. **Completed sessions only:** Active or expired sessions cannot be evaluated.
2. **Insufficient evidence guard:** Completed sessions with zero learner messages return `insufficient_evidence` with `null` scores rather than fabricated numbers.
3. **Prompt injection defense:** Dialogue turns are wrapped in `<untrusted_transcript>` tags and explicitly treated as untrusted data.
4. **Evidence verification:** Every quoted excerpt is verified verbatim against real `messageId` entries in the stored transcript; unverified quotes are discarded.
5. **Consent fairness:** Respecting Margaret’s refusal of a shower is rewarded as a positive care outcome.

## Security & Privacy Considerations

- **No secrets in Git:** `.env`, `.env.*`, and `packages/backend/data/` are gitignored.
- **HTTP hardening:** Disabled `x-powered-by`, security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cross-Origin-Resource-Policy`), `32kb` JSON/URL-encoded body limit, comma-separated CORS origin allowlist, and `trust proxy` enabled in production.
- **Input validation & rate limiting:** All route parameters and bodies are validated with Zod; per-IP rate limiting protects AI endpoints.
- **Safe errors:** Internal stack traces, API keys, and system prompts are never returned to clients.
- **Data retention & deletion:** Expired sessions are automatically purged after `SESSION_RETENTION_HOURS` (default `24`). Learners can also remove their session directly via **Delete session** on the Reflection page.
- **Access model:** Session IDs are random UUIDv4 tokens with no user accounts or personal data collected—appropriate for an educational prototype, **not** multi-tenant clinical records containing PHI.

## Testing, Linting & Build

Use non-interactive mode (`CI=true` in PowerShell, or `CI=true npm ...` on macOS/Linux):

```powershell
$env:CI = "true"
npm run lint
npm run typecheck
npm run test
npm run build
```

## Deployment

### Backend (Render)

1. Push the repository to GitHub (confirm `.env` and `packages/backend/data/` are not tracked).
2. In Render, create a **Blueprint** (auto-reads [render.yaml](render.yaml)) or a **Web Service** targeting this repo:
   - **Build command:** `npm ci --include=dev && npm run build:backend`
   - **Start command:** `node packages/backend/dist/index.js`
   - **Health check path:** `/api/health/live`
3. Set required environment variables in Render Dashboard:
   - `GEMINI_API_KEY`: your Gemini API key
   - `FRONTEND_URL`: your deployed Vercel URL (e.g. `https://your-app.vercel.app`, comma-separated if multiple)
   - Optional: `GEMINI_INPUT_PRICE_PER_MILLION_USD`, `GEMINI_OUTPUT_PRICE_PER_MILLION_USD` (only if verified for your billing tier)
4. **Important persistence note:** Render’s free tier uses an **ephemeral filesystem**. Local `./data/sessions.json` files are lost on restart or redeploy unless you attach a paid Render Persistent Disk and point `SESSION_STORE_PATH` to the mount path (e.g. `/var/data/sessions.json`).

### Frontend (Vercel)

1. Import the repository in Vercel. The root [vercel.json](vercel.json) configures:
   - **Install command:** `npm ci --include=dev`
   - **Build command:** `npm run build:frontend`
   - **Output directory:** `packages/frontend/dist`
   - **SPA rewrites:** routes `/simulation`, `/feedback`, etc. to `/index.html`
   - **Security headers** including `Permissions-Policy: microphone=(self)` for HTTPS voice access
2. Add environment variable:
   - `VITE_API_BASE_URL`: your Render backend URL **without** `/api` (e.g. `https://carecompanion-studio-backend.onrender.com`)
3. Deploy, then copy the final Vercel domain back into Render’s `FRONTEND_URL` so CORS allows requests.

## Resolving Development Server Port Conflicts

If Vite (`5173`) or Express (`3001`) fails with `EADDRINUSE`:

**Windows (PowerShell):**
```powershell
Get-NetTCPConnection -LocalPort 3001,5173 -State Listen | Select-Object LocalPort, OwningProcess
Stop-Process -Id <PID>
```

**macOS / Linux:**
```bash
lsof -i :3001 -i :5173
kill <PID>
```

## Known Limitations

- Educational prototype only—not medical advice or clinical certification.
- Single-instance JSON file storage; not suitable for multi-instance horizontal scaling without a database.
- Ephemeral hosting tiers reset local session JSON files on restart/redeploy.
- No learner login/authentication (UUID-scoped public educational sessions).
- Browser Web Speech API support varies across browsers (best on Chrome/Edge over HTTPS) and may transmit audio to browser-vendor servers.
- SpeechSynthesis mouth animation is approximate (event-based), not amplitude/phoneme-level lip-sync.
- Rate limiting is in-memory per backend process.
