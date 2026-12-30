# KeyMania — Web-Based Piano Rhythm Game & Chord Trainer

KeyMania is a full-stack falling-notes piano rhythm game and interactive chord trainer combining **Piano From Above** visual clarity, **osu!mania** timing judgment & scoring, **Web MIDI API** 61-key hardware support, and a **Laravel REST API** for `.mid` song persistence and score history.

---

## Features
- **61-Key Piano Canvas (`C2–C7` / `MIDI 36–96`)**: 60 FPS HTML5 Canvas with Left Hand (Cyan) and Right Hand (Violet/Pink) falling notes, glowing Hit Line, hit particles, and live pressed-key highlights.
- **osu!mania Scoring & Grading**: `PERFECT` (<= 45ms, 300 pts), `GOOD` (<= 95ms, 100 pts), `MISS` (> 140ms, 0 pts), live combo counter, accuracy %, and `SS / S / A / B / C / D` grades.
- **Practice & Learning Tools**:
  - **Wait Mode**: Automatically pauses scrolling at the Hit Line until all target notes/chords are held.
  - **Speed Control**: `0.25x` to `1.50x` playback speed slider.
  - **A–B Section Loop**: Mark start (`A`) and end (`B`) points on any song to repeat difficult sections.
  - **Real-Time Chord Detector**: Analyzes 3+ held keys and displays the detected chord symbol (`C`, `G`, `Am`, `F`, `Cmaj7`, etc.) above the Hit Line.
- **Song Library & Score Persistence (Laravel API)**: Upload `.mid` files, stream them from `storage/app/public/midis/`, and track Personal Best & score history per song.

---

## Documentation
- [Documentation Index](docs/INDEX.md)
- [Application Blueprint](docs/architecture/APP_BLUEPRINT.md)
- [Database Architecture & Data Flow](docs/architecture/DATABASE_ARCHITECTURE.md)
- [Development Checkpoints](docs/checkpoints/CHECKPOINT.md)

---

## Getting Started Locally

### 1. Backend (Laravel API)
This repository root is the Laravel backend (configured for **lerd** at `https://piano-app.test`).

```bash
# Run migrations and link public storage (already configured if using lerd)
php artisan migrate
php artisan storage:link
```

If you are not using `lerd` and want to run Laravel's built-in dev server instead:
```bash
php artisan serve --port=8000
```
*(If using `php artisan serve`, update `frontend/.env` to `VITE_API_URL=http://127.0.0.1:8000/api`.)*

### 2. Frontend (React + Vite + Tailwind CSS)
```bash
cd frontend
npm install
npm run dev
```
Open the local Vite URL (typically `http://localhost:5173`) in **Google Chrome** or **Microsoft Edge**.

For the integrated Laravel page at `https://piano-app.test`, build the frontend from the project root:

```bash
npm run build
```

The build writes the React bundle to `public/game/`; Laravel serves that bundle from `/`.

---

## Connecting a 61-Key USB/MIDI Keyboard
1. Plug your 61-key MIDI keyboard into your computer via USB.
2. Open KeyMania in **Chrome** or **Edge** (Web MIDI API is supported natively; Firefox/Safari have limited or no Web MIDI support).
3. Allow MIDI device access if the browser prompts for permission.
4. The top-right status badge will turn green and display your keyboard's name (hot-plugging is supported).

### Testing Without a MIDI Keyboard (PC Keyboard Fallback)
- **Lower Manual (`C3–B3`)**: `Z S X D C V G B H N J M`
- **Upper Manual (`C4–E5`)**: `Q 2 W 3 E R 5 T 6 Y 7 U I 9 O 0 P`
- **Octave Shift**: Press `[` / `-` (down) or `]` / `=` (up)
- You can also **click/tap** directly on the bottom piano keys on the canvas.
