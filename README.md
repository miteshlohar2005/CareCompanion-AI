# CareCompanion Studio

An independent educational healthcare training simulator prototype for practicing empathetic, consent-centered care conversations with virtual residents.

## Project Status

**Phase 1: CareCompanion Studio — Foundation & Editorial Redesign** ✅ Complete
**Phase 2: Margaret AI Brain & Intelligent Conversation Engine** ✅ Complete
**Phase 3: Voice Interaction & Character Animation** ✅ Complete
**Phase 4: AI Evaluation, Persistence, Cost Tracking & PDF Reports** ✅ Complete

- Monorepo structure with React/Vite/TypeScript frontend and Express/TypeScript backend
- CareCompanion Studio visual identity: deep forest green (`#173D34`), warm ivory (`#F7F4EC`), muted sage (`#A8B9A5`), charcoal (`#242B27`), and subtle terracotta accents (`#B97860`)
- Editorial typography pairing `Newsreader` (serif headings) with `Inter` (interface text)
- Original fictional SVG illustration of Margaret (82) seated in a sunlit residential care room (`MargaretRoomScene` / `MargaretRoomSceneEnhanced`) with armchair, curtains, plants, teacup, book, reading glasses, breathing, blinking, and six emotional states (`calm`, `hesitant`, `reassured`, `uncomfortable`, plus `listening` and `speaking`)
- **Phase 2: Google Gemini AI Integration** — Live structured AI responses (`gemini-3.5-flash-lite`) for Margaret with emotional state, session stage, consent status, and nonverbal cues, plus End Session modal and Reflection metadata persistence
- **Phase 3: Voice Architecture** — Push-to-talk Web Speech API recognition (`useSpeechRecognition.ts`), browser SpeechSynthesis TTS (`useTextToSpeech.ts`), unified voice conversation state machine (`useVoiceConversation.ts`), and approximate mouth animation synced to SpeechSynthesis `onBoundary` events
- **Phase 4: Evaluation, Safety, Persistence, Cost & PDF Export** — Evidence-based 6-category Gemini evaluation (`Communication`, `Empathy & Active Listening`, `Consent & Autonomy`, `Dignity & Respect`, `Person-Centred Care`, `Safety Awareness`) treating transcripts as untrusted data and honoring refusal as a successful care outcome; atomic JSON file persistence; real Gemini `usageMetadata` token tracking with configurable pricing (`Cost unavailable` when unset); and zero-dependency paginated PDF export (`CareCompanion-Training-Report.pdf`)

## Phase 4 API Endpoints, Storage & Cost Calculation

- **`POST /api/session/:sessionId/evaluate`** — Evaluates completed sessions only, prevents concurrent duplicates (`409`), caches completed evaluations, and supports `?retry=true` after failure.
- **`GET /api/session/:sessionId/evaluation`** — Retrieves cached evaluation report, token usage, and estimated cost.
- **Persistent Storage:** Sessions, transcripts, emotional state history, safety events, token usage, and evaluations are persisted atomically to `SESSION_STORE_PATH` (default `packages/backend/data/sessions.json`), surviving browser refresh and backend restarts. *Deployment limitation:* single-instance JSON file storage is intended for local/educational deployments; multi-instance cloud hosting should replace it with a database.
- **Token Usage & Estimated Cost:** Tracks actual Gemini `promptTokenCount` / `candidatesTokenCount` / `totalTokenCount` separately for conversation and evaluation. Set optional `GEMINI_INPUT_PRICE_PER_MILLION_USD` and `GEMINI_OUTPUT_PRICE_PER_MILLION_USD` in `packages/backend/.env` to display an estimated API cost (distinct from actual billed cost); when unset, the UI honestly displays **`Cost unavailable`**.
- **PDF Report:** Client-side zero-dependency PDF 1.4 generator (`packages/frontend/src/utils/pdfReport.ts`) with automatic wrapping, multi-page pagination, branding, scores, evidence, safety observations, cost/disclaimer, downloaded as `CareCompanion-Training-Report.pdf`.
- **Known Limitations:** Educational simulation only (not medical advice or clinical certification); single-instance JSON file storage; browser speech recognition may transmit audio to external vendor services.

## Voice Architecture & Controls (Phase 3)

- **Active STT Provider:** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, `en-US`, push-to-talk). Supported in Chrome and Edge; unsupported browsers fall back to text input.
- **Active TTS Provider:** Browser `window.speechSynthesis` (no mandatory paid cloud TTS required). Selects an available gentle English female voice where possible; voice quality varies by OS/browser and an elderly-sounding voice is not guaranteed.
- **Cloud TTS:** Optional Gemini Cloud TTS was deferred to avoid delaying Phase 3 on quota/audio setup; browser SpeechSynthesis is the active provider.
- **Controls:** Mic mute, Push-to-Talk (`Press to Speak`), Speaker mute, Replay last response, Stop speaking, unified text fallback, and accessible End Session confirmation modal.
- **Animation Sync:** Because browser SpeechSynthesis does not expose a raw audio stream for amplitude analysis, mouth movement is approximately synchronized using SpeechSynthesis start, `onBoundary` events (where supported), and end events.
- **Known Limitations:** Hands-free mode, phoneme-level lip-sync, and cloud TTS are not included in Phase 3. Raw microphone audio is never stored.

## Privacy Note (Speech Recognition & AI)

When using push-to-talk, CareCompanion Studio requests microphone access on demand and does **not** store raw microphone audio. **Browser-based speech recognition may transmit audio to external speech-processing services operated by the browser vendor.** Do not assume that all audio is processed locally, and avoid speaking real resident names or sensitive personal information during training.

**AI Dialogue (Phase 2/3):** Text and finalized speech transcripts sent to Margaret are transmitted to the configured Google Gemini API provider. API keys are stored only on the backend and never exposed to the browser.

This is a fictional educational simulation. No real residents, personal information, or medical data are involved. The simulator does not provide medical advice and should not be used for clinical decision-making.

## Manual Phase 3 Testing Checklist

1. Open `http://localhost:5173/simulation` with backend running on `http://localhost:3001`.
2. Confirm `Backend Connected` and `AI Configured (unverified)` appear.
3. Click **Press to Speak**, grant microphone permission, say *"Good morning Margaret, my name is Sam"*, and confirm interim/final transcription submits once.
4. Confirm Margaret replies with live Gemini dialogue, speaks via browser SpeechSynthesis, and her expression/mouth animate subtly.
5. Test **Replay**, **Stop** (while speaking), **Mute speaker**, **Mute mic**, and a typed follow-up asking Margaret your name.
6. Confirm **End Session** opens the custom editorial modal, **Continue session** preserves the session, and confirming navigates to `/feedback?sessionId=...` with actual duration, message count, emotion, consent status, and saved transcript (surviving refresh).
7. Click **Practice again** and confirm voice state and transcript reset cleanly.

## Architecture

```
carecompanion-ai/
├── packages/
│   ├── frontend/          # React + Vite + TypeScript
│   │   ├── public/        # favicon.svg
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── ui/           # Button, Input, Card
│   │   │   │   ├── layout/       # Header, Footer, TrainerSupportModal
│   │   │   │   ├── simulation/   # VoiceWaveform, ResidentAvatar, residentAvatarStates, TranscriptPanel
│   │   │   │   └── feedback/     # FeedbackEmptyState
│   │   │   ├── pages/            # WelcomePage, SimulationPage, FeedbackPage
│   │   │   ├── services/         # api.ts
│   │   │   ├── types/            # Shared type definitions
│   │   │   └── utils/            # cn.ts
│   │   └── ...
│   └── backend/           # Express + TypeScript
│       ├── src/
│       │   ├── routes/       # health.ts, session.ts
│       │   ├── middleware/   # errorHandler.ts, requestLogger.ts
│       │   ├── config/       # index.ts
│       │   ├── validation/   # schemas.ts
│       │   ├── session/      # index.ts, types.ts (in-memory session store)
│       │   ├── services/     # margaret.ts (Gemini AI integration)
│       │   └── index.ts      # Server entry point
│       └── ...
```

## Installation

```bash
# Install all dependencies
npm install
```

## Environment Configuration

**Backend:** Copy `packages/backend/.env.example` to `packages/backend/.env` and configure:

```env
# Server
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Google Gemini AI (Phase 2) — REQUIRED for AI dialogue
# Get your API key from https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-1.5-flash
GEMINI_TIMEOUT_MS=15000
GEMINI_MAX_RETRIES=2

# Session Limits
MAX_SESSION_DURATION_MINUTES=30
MAX_SESSION_MESSAGES=50
SESSION_TTL_MINUTES=60

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=30

# Logging
LOG_LEVEL=info
```

**Frontend:** No additional environment variables required. The dev server proxies `/api` to the backend.

## Development

> **Tip:** Before starting development servers, check that ports `5173` (frontend) and `3001` (backend) are not already running to avoid duplicate dev server instances.

```bash
# Run both frontend and backend concurrently
npm run dev

# Or run individually (in separate terminals)
npm run dev:frontend    # Frontend on http://localhost:5173
npm run dev:backend     # Backend on http://localhost:3001
```

## Resolving Development Server Port Conflicts

If Vite (`5173`) or Express (`3001`) fails with `EADDRINUSE` or Vite silently bumps to another port (such as `5174`), stop the existing process instead of leaving duplicate development servers running.

### 1. Find the process using the port

**Windows (PowerShell):**
```powershell
# Check frontend port (5173)
Get-NetTCPConnection -LocalPort 5173 -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess

# Check backend port (3001)
Get-NetTCPConnection -LocalPort 3001 -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess

# Alternative with netstat
netstat -ano | findstr ":5173"
netstat -ano | findstr ":3001"
```

**macOS / Linux:**
```bash
lsof -i :5173
lsof -i :3001
```

### 2. Inspect and stop only the duplicate server process

**Windows (PowerShell):**
```powershell
# Replace <PID> with the OwningProcess value from step 1
Get-Process -Id <PID> | Select-Object Id, ProcessName, StartTime
Stop-Process -Id <PID>

# If the process refuses to exit gracefully
Stop-Process -Id <PID> -Force
```

**macOS / Linux:**
```bash
# Replace <PID> with the PID returned by lsof
ps -p <PID> -o pid,comm,args
kill <PID>
```

### 3. Optional: Run on alternate ports intentionally

If another application permanently owns `3001` or `5173`:

1. **Backend:** Copy `packages/backend/.env.example` to `packages/backend/.env` and set:
   ```env
   PORT=3002
   FRONTEND_URL=http://localhost:5174
   ```
2. **Frontend:** Update `server.proxy['/api'].target` in `packages/frontend/vite.config.ts` to match your backend port, and pass `--port 5174` when starting Vite (`npm run dev:frontend -- --port 5174`).
3. Make sure `FRONTEND_URL` in the backend `.env` matches the exact frontend origin so CORS continues to work.

### 4. Verify only one instance is running

- Stop extra terminals before re-running `npm run dev`.
- Check `http://localhost:3001/api/health` returns `{ "status": "ok", ... }`.
- Check `http://localhost:5173` loads the app on the expected port.

## Testing

> Note: The package `test` script launches `vitest`. For a single non-watch run, pass `-- --run` or set `CI=true`.

```bash
# Run all tests once (CI / non-watch mode)
npm run test --workspace=packages/frontend -- --run
npm run test --workspace=packages/backend -- --run

# Run with coverage
npm run test:coverage
```

## Linting & Type Checking

```bash
# Lint all
npm run lint

# Type check all
npm run typecheck
```

## Building

```bash
# Production build
npm run build

# Build individually
npm run build:frontend
npm run build:backend
```

## URLs

- **Frontend (dev):** http://localhost:5173
- **Backend (dev):** http://localhost:3001
- **Health Check:** http://localhost:3001/api/health
- **Ready Check:** http://localhost:3001/api/health/ready
- **Live Check:** http://localhost:3001/api/health/live

## Pages

1. **Welcome (/)** — Two-column hero with Margaret's original SVG illustration, scenario summary, learning objectives, how-it-works grid, corrected microphone/privacy notice, and fictional disclaimer
2. **Simulation (/simulation)** — Resident avatar with 6 live emotional states driven by AI (`calm`, `listening`, `speaking`, `hesitant`, `reassured`, `uncomfortable`), voice waveform ring, live transcript with text fallback, session initialization, and trainer support modal
3. **Feedback (/feedback)** — Empty state explaining that automated feedback reports are pending future phase integration

## Phase 2 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/session` | Create a new simulation session |
| `POST` | `/api/session/:sessionId/message` | Send a learner message, receive Margaret's AI response |
| `GET` | `/api/session/:sessionId` | Get full session state and conversation history |
| `POST` | `/api/session/:sessionId/end` | End a session and get completion metadata |

### Example Request/Response

**Start Session:**
```json
POST /api/session
Response: 201
{
  "sessionId": "uuid",
  "initialMessage": {
    "id": "uuid",
    "role": "system",
    "content": "You are stepping into Margaret's room for morning care...",
    "timestamp": "2026-12-23T08:00:00.000Z"
  },
  "createdAt": "2026-12-23T08:00:00.000Z",
  "status": "active"
}
```

**Send Message:**
```json
POST /api/session/:sessionId/message
{ "content": "Good morning, Margaret. I'm here to help you with your shower." }
Response: 200
{
  "sessionId": "uuid",
  "userMessage: { "id": "...", "role": "user", "content": "...", "timestamp": "..." },
  "margaretResponse": {
    "reply": "Oh... good morning. A shower? Now? I... I'm not sure I need one today.",
    "emotionalState": "hesitant",
    "sessionStage": "rapport",
    "consentStatus": "undecided",
    "nonverbalCue": "Margaret glances toward the window, fingers tightening on her cardigan"
  },
  "sessionState": { "emotionalState": "hesitant", "sessionStage": "rapport", "consentStatus": "undecided" }
}
```

## Known Limitations (Phase 2)

- Voice recognition/synthesis not connected (clearly marked in UI — Phase 3)
- Feedback generation not implemented (empty state shown — Phase 5)
- Session persistence uses in-memory store; sessions lost on backend restart (Phase 4)
- No authentication or database configured
- Distress detection not implemented (trainer support modal is manual only)
- No conversation export or trainer dashboard (Phase 6)

## Next Steps (Future Phases)

- Phase 3: Voice Integration (speech recognition, speech synthesis)
- Phase 4: Session Management (persistence, history, export)
- Phase 5: Feedback Generation (automated assessment, report download)
- Phase 6: Trainer Dashboard (multi-student, analytics, alerts)

## Verification Results

```
✓ npm run lint        — Clean (no errors/warnings)
✓ npm run typecheck   — Clean (TypeScript strict mode)
✓ npm run test        — 34 tests passing (5 backend, 29 frontend)
✓ npm run build       — Successful production builds for both packages
✓ npm run dev         — Frontend http://localhost:5173, Backend http://localhost:3001
```

Live Gemini integration verification: **Requires valid `GEMINI_API_KEY` in backend `.env`** — without it, AI endpoints return `503 AI service not configured`. With valid credentials, Margaret responds with structured JSON including emotional state, session stage, consent status, and nonverbal cues.