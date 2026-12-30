# KeyMania — Development Checkpoint Documentation

**Project:** KeyMania (Web-Based Piano Rhythm Game & Chord Trainer)  
**Date:** 2026-12-30  
**Status:** All Phases (1–4) + Auth, Favorites & osu!-Style Lobby Complete

---

## Checkpoint Summary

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

## Verification Evidence
- `cd frontend && npm run build`: Passed (`vite build`)
- `cd frontend && npm run lint`: Passed (`oxlint`, 0 warnings, 0 errors across 18 files)
- `php artisan test`: Passed (2 tests, 2 assertions)
- `php artisan migrate`: All 6 custom migrations applied (`DONE`)
