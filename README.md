# CareCompanion Studio

An independent educational healthcare training simulator prototype for practicing empathetic, consent-centered care conversations with virtual residents.

## Project Status

**Phase 1: CareCompanion Studio — Foundation & Editorial Redesign** ✅ Complete (AI and voice integration pending)
- Monorepo structure with React/Vite/TypeScript frontend and Express/TypeScript backend
- CareCompanion Studio visual identity: deep forest green (`#173D34`), warm ivory (`#F7F4EC`), muted sage (`#A8B9A5`), charcoal (`#242B27`), and subtle terracotta accents (`#B97860`)
- Editorial typography pairing `Newsreader` (serif headings) with `Inter` (interface text)
- Original fictional SVG illustration of Margaret (82) seated in a sunlit residential care room (`MargaretRoomScene`) with armchair, curtains, plants, teacup, book, reading glasses, subtle breathing & blinking animations, and six prepared states (`idle`, `listening`, `speaking`, `hesitant`, `reassured`, `uncomfortable`)
- Editorial Welcome page introducing Scenario 01: Morning Care, Margaret's human-centered story, estimated duration, numbered learning objectives (`01 Communication`, `02 Consent`, `03 Dignity`), and transparent privacy/fictional disclosure
- Three-panel desktop Simulation Studio (left scenario context/progress/timer/support, center room scene/captions/voice controls, right live transcript with auto-scroll control & text fallback) with character-first mobile expandable panels
- Editorial Training Reflection page (`/feedback`) preparing Communication, Consent, Dignity, What went well, Opportunities for improvement, Suggested alternative phrases, session duration, estimated cost, Download report, and Practice again with an honest empty state
- Backend with Express, TypeScript, health endpoints, CORS, and error handling

> **Pending Integration:** Live Gemini AI responses (Phase 2), browser speech recognition / synthesis (Phase 3), session persistence (Phase 4), and automated feedback generation (Phase 5) are **not yet integrated**.

## Privacy Note (Speech Recognition)

When voice input is integrated in a future phase, CareCompanion AI will request microphone access. **Browser-based speech recognition may transmit audio to external speech-processing services operated by the browser vendor.** Do not assume that all audio is processed locally, and avoid speaking real resident names or sensitive personal information during training.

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
│   │   │   │   ├── simulation/   # VoiceWaveform, ResidentAvatar, residentAvatarStates, TranscriptPanel, SimulationControls
│   │   │   │   └── feedback/     # FeedbackEmptyState
│   │   │   ├── pages/            # WelcomePage, SimulationPage, FeedbackPage
│   │   │   ├── services/         # api.ts
│   │   │   ├── types/            # Shared type definitions
│   │   │   └── utils/            # cn.ts
│   │   └── ...
│   └── backend/           # Express + TypeScript
│       ├── src/
│       │   ├── routes/       # health.ts
│       │   ├── middleware/   # errorHandler.ts, requestLogger.ts
│       │   ├── config/       # index.ts
│       │   ├── validation/   # schemas.ts
│       │   └── index.ts      # Server entry point
│       └── ...
```

## Installation

```bash
# Install all dependencies
npm install
```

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
2. **Simulation (/simulation)** — Resident avatar stage with 6 prepared states (`idle`, `listening`, `speaking`, `hesitant`, `reassured`, `uncomfortable`), voice waveform ring, transcript panel, unified controls, pending-integration banners, and trainer support modal
3. **Feedback (/feedback)** — Empty state explaining that automated feedback reports are pending future phase integration

## Known Limitations (Phase 1)

- Voice recognition/synthesis not connected (clearly marked in UI)
- AI responses not integrated (Phase 1 placeholder demo flow only)
- Feedback generation not implemented (empty state shown)
- No conversation memory/persistence
- No authentication or database configured
- Gemini API not integrated
- Distress detection not implemented (trainer support modal is manual only)

## Next Steps (Future Phases)

- Phase 2: AI Integration (Gemini API, conversation memory, safety routing)
- Phase 3: Voice Integration (speech recognition, speech synthesis)
- Phase 4: Session Management (persistence, history, export)
- Phase 5: Feedback Generation (automated assessment, report download)
- Phase 6: Trainer Dashboard (multi-student, analytics, alerts)
