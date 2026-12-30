# KeyMania — Application Blueprint & System Architecture

Dokumen ini menjelaskan cetak biru (*blueprint*) arsitektur **KeyMania** secara end-to-end: struktur proyek, alur navigasi, arsitektur engine 60 FPS di sisi klien, kontrak REST API di Laravel, serta titik ekspansi untuk instrumen tambahan (`guitar`, `bass`).

---

## 1. Struktur Monorepo & Ownership

```text
piano-app/
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/
│   │   │   ├── AuthController.php        # Register, login, logout, me (Bearer SHA-256)
│   │   │   ├── SongController.php        # List, upload .mid, stream binary, delete, favorite
│   │   │   ├── ScoreController.php       # Save play session, list user song history
│   │   │   └── LeaderboardController.php # Global ranked score & per-song leaderboard
│   │   └── Middleware/
│   │       └── AuthenticateApiToken.php  # Required & optional Bearer token resolver
│   └── Models/                           # User, UserToken, Song, Score, Favorite
├── database/migrations/                  # 6 custom KeyMania migrations
├── routes/api.php                        # REST API routes (/api/*)
├── docs/
│   ├── INDEX.md                          # Central documentation index
│   ├── architecture/
│   │   ├── APP_BLUEPRINT.md              # Blueprint aplikasi (dokumen ini)
│   │   └── DATABASE_ARCHITECTURE.md      # ERD, arus data, & spesifikasi tabel
│   └── checkpoints/
│       └── CHECKPOINT.md                 # Log fase & bukti verifikasi
└── frontend/
    └── src/
        ├── components/                   # AuthScreen, OsuLobby, PianoCanvas, HudOverlay, ControlBar, ResultModal, SongLibrary, LeaderboardModal
        ├── engine/
        │   ├── devices/deviceRegistry.js # Registry instrumen (piano, guitar, bass) & classifier MIDI
        │   ├── midiInput.js              # Web MIDI API + PC keyboard fallback + device filter
        │   ├── midiParser.js             # Parser .mid (@tonejs/midi) + demo C-G-Am-F
        │   ├── judge.js                  # Timing window (PERFECT/GOOD/MISS), combo, grade SS-D
        │   ├── chordDetector.js          # Deteksi simbol chord real-time (3+ tuts)
        │   └── audioEngine.js            # Tone.js PolySynth feedback
        ├── services/api.js               # REST API client + token persistence
        └── App.jsx                       # State orchestrator (auth -> lobby -> playing)
```

---

## 2. Alur Layar & State Machine (`App.jsx`)

```mermaid
flowchart LR
    Auth["AuthScreen\n(Sign In / Register / Guest)"]
    Lobby["OsuLobby\n(Song Select, Mode, Speed, Favorites, Leaderboard)"]
    Arena["PianoCanvas Arena\n(60 FPS Falling Notes + HUD + ControlBar)"]
    Result["ResultModal\n(Grade SS-D, Stats, Auto-Save Score)"]

    Auth -->|"Authenticated / Guest"| Lobby
    Lobby -->|"Play Now"| Arena
    Arena -->|"Song Complete"| Result
    Result -->|"Retry"| Arena
    Result -->|"Lobby"| Lobby
    Arena -->|"Back to Lobby"| Lobby
    Lobby -->|"Logout"| Auth
```

---

## 3. Arsitektur Client Engine (Zero-Latency 60 FPS)

```mermaid
flowchart TD
    MIDI["USB-MIDI Keyboard\n(Web MIDI API)"] --> Input["midiInput.js\n(Filter by selectedDeviceId)"]
    KB["PC Keyboard Fallback\n(Z-M, Q-P, [/] Oct)"] --> Input
    Ptr["Canvas Pointer\n(Click / Tap Keys)"] --> Input

    Input -->|"noteOn / noteOff"| Judge["judge.js\n(Rhythm <=45/95/140ms | Wait Mode)"]
    Input -->|"activeNotes Set"| Chord["chordDetector.js\n(Live Chord Symbol)"]
    Input -->|"noteOn / noteOff"| Audio["audioEngine.js\n(Tone.js PolySynth)"]

    Judge -->|"score, combo, particles"| Canvas["PianoCanvas.jsx\n(61-Key C2-C7, 60 FPS RAF)"]
    Chord -->|"detectedChord"| HUD["HudOverlay.jsx"]
    Judge -->|"stats, lastJudgment"| HUD
```

- **Rhythm Mode**: Waktu berjalan kontinu (`dt * speedRate`). `noteOn` dicocokkan dengan not `pending` terdekat pada tuts yang sama; not yang terlewat `> 140ms` otomatis `MISS`.
- **Wait Mode**: Clock berhenti tepat pada timestamp not `pending` pertama (`firstPending.timeMs`) sampai seluruh not pada grup chord tersebut (`<= 35ms`) ditahan bersamaan.

---

## 4. Kontrak API & Keamanan

| Group | Endpoints | Auth |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login` | Public |
| **Auth Session** | `GET /api/auth/me`, `POST /api/auth/logout` | `api.auth` (Required) |
| **Songs** | `GET /api/songs`, `POST /api/songs`, `GET /api/songs/{id}/midi`, `DELETE /api/songs/{id}` | `api.auth:optional` |
| **Favorites** | `POST /api/songs/{id}/favorite` | `api.auth` (Required) |
| **Scores & Rank** | `POST /api/scores`, `GET /api/songs/{id}/scores`, `GET /api/leaderboard`, `GET /api/songs/{id}/leaderboard` | `api.auth:optional` |

- Token disimpan di tabel `user_tokens` dalam bentuk hash `SHA-256`.
- File `.mid` disimpan di `storage/app/public/midis/` dan di-stream melalui `SongController@midi`.

---

## 5. Blueprint Ekspansi Multi-Instrumen (`guitar` / `bass`)

1. **Registry** ([deviceRegistry.js](../../frontend/src/engine/devices/deviceRegistry.js)): Ubah `supported: true` pada `guitar` atau `bass` dan tentukan rentang MIDI/audio.
2. **Input Adapter**: Tambahkan `guitarInput.js` (Web MIDI guitar atau Web Audio API pitch-detection) dengan interface event yang sama (`onNoteOn`, `onNoteOff`).
3. **Renderer**: Tambahkan `FretboardCanvas.jsx` terpisah tanpa mengubah [PianoCanvas.jsx](../../frontend/src/components/PianoCanvas.jsx).
4. **Backend**: Sudah siap — `songs.instrument` dan `scores.instrument` mendukung `'piano'`, `'guitar'`, dan `'bass'`.
