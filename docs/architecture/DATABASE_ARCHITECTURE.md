# KeyMania — Database & Data Flow Architecture

Dokumen ini menjadi referensi tunggal (**Single Source of Truth**) untuk skema database, relasi antar tabel, dan arus data aplikasi KeyMania. Setiap perubahan migrasi atau ekspansi instrumen (seperti penambahan `guitar` atau `bass`) diperbarui di dokumen ini.

---

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ user_tokens : "issues"
    users ||--o{ songs : "uploads"
    users ||--o{ scores : "records"
    users ||--o{ favorites : "bookmarks"
    users ||--|| user_progressions : "owns"
    users ||--o{ song_progressions : "masters"
    songs ||--o{ scores : "has"
    songs ||--o{ favorites : "marked in"
    songs ||--o{ song_progressions : "tracked by"

    users {
        bigint id PK
        string name
        string email UK
        string password
        timestamp email_verified_at
        timestamps created_at_updated_at
    }

    user_tokens {
        bigint id PK
        bigint user_id FK
        string token UK "SHA-256 (64)"
        timestamp created_at
    }

    songs {
        bigint id PK
        bigint user_id FK "nullable, nullOnDelete"
        string title
        string artist "nullable"
        string instrument "piano | guitar | bass"
        string midi_path "storage/app/public/midis/*"
        int bpm "default: 120"
        int duration_ms "default: 0"
        timestamps created_at_updated_at
    }

    scores {
        bigint id PK
        bigint user_id FK "nullable, cascadeOnDelete"
        bigint song_id FK "cascadeOnDelete"
        string instrument "piano | guitar | bass"
        enum mode "rhythm | wait"
        decimal speed_rate "3,2 (0.25 - 1.50)"
        int score
        decimal accuracy "5,2"
        int max_combo
        int perfect_count
        int good_count
        int miss_count
        string grade "SS | S | A | B | C | D"
        timestamp played_at
    }

    favorites {
        bigint id PK
        bigint user_id FK "cascadeOnDelete"
        bigint song_id FK "cascadeOnDelete"
        timestamp created_at
    }

    user_progressions {
        bigint id PK
        bigint user_id FK UK
        int xp
        int level
        int streak
        int daily_goal_minutes
        int practiced_minutes_today
        date practice_date
        date last_practice_date
        timestamps created_at_updated_at
    }

    song_progressions {
        bigint id PK
        bigint user_id FK
        bigint song_id FK "nullable"
        string song_key
        tinyint stars "0-3"
        decimal mastery "0-100"
        decimal best_accuracy "0-100"
        bigint best_score
        int plays
        timestamps created_at_updated_at
    }
```

---

## 2. Arus Data (Data Flow)

```mermaid
flowchart LR
    Client["Frontend (React + Canvas + Web MIDI)"]
    AuthAPI["AuthController (/api/auth/*)"]
    SongAPI["SongController (/api/songs/*)"]
    ScoreAPI["ScoreController (/api/scores)"]
    ProgressionAPI["ProgressionController (/api/progression/*)"]
    Storage["Public Disk (storage/app/public/midis/)"]
    DB[("MySQL Database")]

    Client -->|"Register / Login"| AuthAPI
    AuthAPI -->|"Hash password & issue SHA-256 token"| DB
    Client -->|"Upload .mid (multipart)"| SongAPI
    SongAPI -->|"Store binary .mid"| Storage
    SongAPI -->|"Save metadata + instrument"| DB
    Client -->|"Toggle Favorite / List Songs"| SongAPI
    Client -->|"Finish Song -> Save Score"| ScoreAPI
    ScoreAPI -->|"Insert score (user_id, song_id, instrument)"| DB
    Client -->|"Finish song -> sync progression (Bearer)"| ProgressionAPI
    ProgressionAPI -->|"Upsert XP, level, streak & song mastery"| DB
```

---

## 3. Detail Tabel & Relasi

| Tabel | Primary Key | Foreign Keys & Cascade | Catatan Arsitektur |
| :--- | :--- | :--- | :--- |
| `users` | `id` | — | Akun pemain |
| `user_tokens` | `id` | `user_id` → `users.id` (`cascadeOnDelete`) | Bearer token di-hash SHA-256; mendukung multi-device |
| `songs` | `id` | `user_id` → `users.id` (`nullable`, `nullOnDelete`) | Menyimpan metadata `.mid` & `instrument` (`piano`/`guitar`/`bass`) |
| `scores` | `id` | `user_id` → `users.id` (`nullable`, `cascadeOnDelete`)<br>`song_id` → `songs.id` (`cascadeOnDelete`) | Menyimpan hasil sesi main; sumber kalkulasi Personal Best per user |
| `favorites` | `id` | `user_id` → `users.id` (`cascadeOnDelete`)<br>`song_id` → `songs.id` (`cascadeOnDelete`) | `unique(user_id, song_id)` mencegah duplikasi bookmark lagu |
| `user_progressions` | `id` | `user_id` → `users.id` (`cascadeOnDelete`, unique) | Satu profil progression per akun; menyimpan XP, level, streak, dan target latihan harian |
| `song_progressions` | `id` | `user_id` → `users.id` (`cascadeOnDelete`)<br>`song_id` → `songs.id` (`nullable`, `nullOnDelete`) | `unique(user_id, song_key)`; menyimpan stars, mastery, best score/accuracy, dan jumlah play |

---

## 4. Aturan Ekspansi Multi-Instrumen
- Kolom `instrument` pada `songs` dan `scores` default ke `'piano'`.
- Query `GET /api/songs?instrument=<name>` memfilter lagu berdasarkan instrumen aktif di frontend ([deviceRegistry.js](../../frontend/src/engine/devices/deviceRegistry.js)).
- Penambahan instrumen baru (`guitar`, `bass`) cukup menambahkan nilai validasi baru jika perlu, tanpa mengubah struktur relasi utama.
