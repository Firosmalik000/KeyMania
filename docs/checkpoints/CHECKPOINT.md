# KeyMania — Development Checkpoint Documentation

**Project:** KeyMania (Web-Based Piano Rhythm Game & Chord Trainer)  
**Date:** 2026-12-30  
**Status:** Roadmap Phases 0–4 complete and verified; multiplayer/guitar expansion remains future work

---

## Checkpoint Summary

## Product Roadmap Checkpoints

| Roadmap Phase | Scope | Key Files | Status |
| :--- | :--- | :--- | :--- |
| **Phase 0 — Laravel Integration** | React frontend is served by Laravel at `/`; integrated build writes to `public/game/`; guest users open the lobby directly; `/game` redirects to `/` | `routes/web.php`, `frontend/vite.config.js`, `package.json`, `composer.json`, `.gitignore` | **Verified** |
| **Phase 1 — Core Game Loop** | Song select, Beginner/Intermediate/Advanced difficulty, countdown, combo multiplier (`×1–×4`), progress bar, pause/restart, and result screen | `frontend/src/App.jsx`, `frontend/src/components/OsuLobby.jsx`, `frontend/src/components/CountdownOverlay.jsx`, `frontend/src/components/ControlBar.jsx`, `frontend/src/components/ResultModal.jsx`, `frontend/src/engine/judge.js` | **Verified** |
| **Phase 2 — Learning Features** | Practice Mistakes, early/late timing feedback, metronome/count-in with toggle, Beginner Lessons, and difficulty-specific timing windows | `frontend/src/components/ResultModal.jsx`, `frontend/src/components/HudOverlay.jsx`, `frontend/src/components/OsuLobby.jsx`, `frontend/src/engine/audioEngine.js`, `frontend/src/engine/judge.js`, `frontend/src/engine/lessons.js` | **Verified** |
| **Phase 3 — Player Progression** | XP, level, stars per song, mastery, daily practice goal, streak, progress rewards, and local persistence | `frontend/src/services/progression.js`, `frontend/src/App.jsx`, `frontend/src/components/OsuLobby.jsx`, `frontend/src/components/ResultModal.jsx` | **Verified** |
| **Phase 4 — Account Progression Sync** | Authenticated XP, level, stars, mastery, daily goal, and streak are persisted per user in Laravel and rehydrated by React; guest fallback remains local | `app/Http/Controllers/Api/ProgressionController.php`, `app/Models/UserProgression.php`, `app/Models/SongProgression.php`, `database/migrations/2026_12_30_000007..000008_*`, `frontend/src/services/api.js`, `frontend/src/App.jsx` | **Verified** |
| **Future Phase 5 — Social & Instrument Expansion** | Multiplayer, guitar/bass gameplay content, and advanced competitive systems | — | **Not started** |

### Roadmap Verification Evidence

- `npm --prefix frontend run lint`: Passed with 0 warnings and 0 errors.
- `npm run build`: Passed; Laravel assets and React game bundle generated successfully.
- Browser verification: `piano-app.test` opened the lobby directly as Guest.
- Browser verification: song select, difficulty selection, countdown, pause, restart, and result screen passed.
- Browser verification: lesson modal, guided lesson start, metronome toggle, XP reward, streak, daily goal, and Practice Mistakes passed.
- Progression unit smoke check: XP, level, stars, mastery, daily minutes, and streak updated correctly.
- `php artisan test`: Passed, including authenticated progression read/write coverage (8 assertions).
- `GET /api/progression` and `POST /api/progression/sessions` verified behind Bearer-token auth; account data is stored in `user_progressions` and `song_progressions`.
- Known non-blocking build warning: React bundle is approximately 580 kB and can be code-split later.

| Checkpoint | Scope | Key Files | Status |
| :--- | :--- | :--- | :--- |
| **Phase 1** | 61-Key Canvas (`C2–C7`), Web MIDI + Keyboard Fallback, MIDI Parser, Built-in Demo (`C → G → Am → F`), Tone.js Synth | `frontend/src/components/PianoCanvas.jsx`, `frontend/src/engine/midiInput.js`, `frontend/src/engine/midiParser.js`, `frontend/src/engine/audioEngine.js` | Verified |
| **Phase 2** | osu! Timing Judgment (`PERFECT`/`GOOD`/`MISS`), Combo/Accuracy/Grades (`SS–D`), Wait Mode, Speed Control (`0.25x–1.50x`), A–B Loop, Live Chord Detector, HUD & Result Modal | `frontend/src/engine/judge.js`, `frontend/src/engine/chordDetector.js`, `frontend/src/components/HudOverlay.jsx`, `frontend/src/components/ControlBar.jsx`, `frontend/src/components/ResultModal.jsx` | Verified |
| **Phase 3** | Laravel REST API, `songs` & `scores` tables, `.mid` storage (`storage/app/public/midis/`), CORS, `SongLibrary` | `app/Http/Controllers/Api/SongController.php`, `app/Http/Controllers/Api/ScoreController.php`, `database/migrations/2026_12_30_000001..000002_*`, `frontend/src/services/api.js`, `frontend/src/components/SongLibrary.jsx` | Verified |
| **Phase 4 & Upgrade** | User Auth (`register`/`login`/`logout`/`me`), User-scoped Personal Best & Favorites (`favorites`, `user_tokens`), Interactive osu!-Style Song Select & Mode Lobby, Root `README.md` | `app/Http/Controllers/Api/AuthController.php`, `app/Http/Middleware/AuthenticateApiToken.php`, `database/migrations/2026_12_30_000003..000005_*`, `frontend/src/components/AuthScreen.jsx`, `frontend/src/components/OsuLobby.jsx`, `README.md` | Verified |
| **Phase 5 (Device & Leaderboard)** | Instrument/Device Separation (`piano`, slot `guitar`/`bass`), MIDI Device Selector, Global & Per-Song Leaderboards, Separate `DATABASE_ARCHITECTURE.md` | `frontend/src/engine/devices/deviceRegistry.js`, `database/migrations/2026_12_30_000006_*`, `app/Http/Controllers/Api/LeaderboardController.php`, `frontend/src/components/LeaderboardModal.jsx`, `docs/architecture/DATABASE_ARCHITECTURE.md` | Verified |

---

## Database Architecture
Untuk skema database, ERD, dan arus data lengkap, lihat dokumen terpisah: [DATABASE_ARCHITECTURE.md](../architecture/DATABASE_ARCHITECTURE.md).

## REST API Endpoints (`/api`)
- `POST /api/auth/register` — Create account & issue Bearer token
- `POST /api/auth/login` — Authenticate & issue Bearer token
- `GET /api/auth/me` — Get current authenticated user (Bearer required)
- `POST /api/auth/logout` — Revoke current Bearer token (Bearer required)
- `GET /api/songs` — List songs with user-scoped `best_score`, `best_grade`, `best_accuracy`, `plays_count`, `is_favorite`
- `POST /api/songs` — Upload `.mid` (`multipart/form-data`)
- `GET /api/songs/{song}/midi` — Stream `.mid` binary
- `DELETE /api/songs/{song}` — Delete song & `.mid` file
- `POST /api/songs/{song}/favorite` — Toggle favorite for current user (Bearer required)
- `POST /api/scores` — Save play session score
- `GET /api/songs/{song}/scores` — Retrieve score history ordered by `played_at` desc
- `GET /api/leaderboard` — Global Ranked Score leaderboard (`?instrument=piano`)
- `GET /api/songs/{song}/leaderboard` — Per-song leaderboard ordered by best score desc
- `GET /api/progression` — Read the authenticated player's progression profile
- `POST /api/progression/sessions` — Persist a completed song session and return updated XP/progression

## Verification Evidence
- `cd frontend && npm run build`: Passed (`vite build`)
- `cd frontend && npm run lint`: Passed (`oxlint`, 0 warnings, 0 errors across 18 files)
- `php artisan test`: Passed (3 tests, 10 assertions)
- `php artisan migrate`: All 8 custom migrations applied (`DONE`)
