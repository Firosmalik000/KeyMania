<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Favorite;
use App\Models\Song;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SongController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()?->id;
        $instrument = $request->query('instrument');

        $songs = Song::query()
            ->when($instrument, fn ($q) => $q->where('instrument', $instrument))
            ->with(['scores' => function ($q) use ($userId) {
                if ($userId) {
                    $q->where('user_id', $userId);
                }
                $q->orderByDesc('score');
            }])
            ->when($userId, function ($q) use ($userId) {
                $q->withExists(['favorites as is_favorite' => fn ($fq) => $fq->where('user_id', $userId)]);
            })
            ->withCount(['scores' => function ($q) use ($userId) {
                if ($userId) {
                    $q->where('user_id', $userId);
                }
            }])
            ->orderByDesc('created_at')
            ->get()
            ->map(function (Song $song) use ($userId) {
                $best = $song->scores->first();
                return [
                    'id' => $song->id,
                    'user_id' => $song->user_id,
                    'title' => $song->title,
                    'artist' => $song->artist,
                    'instrument' => $song->instrument ?? 'piano',
                    'bpm' => $song->bpm,
                    'duration_ms' => $song->duration_ms,
                    'plays_count' => $song->scores_count,
                    'is_favorite' => $userId ? (bool) ($song->is_favorite ?? false) : false,
                    'best_score' => $best?->score,
                    'best_grade' => $best?->grade,
                    'best_accuracy' => $best?->accuracy,
                    'created_at' => $song->created_at,
                ];
            });

        return response()->json($songs);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'artist' => ['nullable', 'string', 'max:255'],
            'instrument' => ['nullable', 'string', 'in:piano,guitar,bass'],
            'bpm' => ['nullable', 'integer', 'min:20', 'max:400'],
            'duration_ms' => ['nullable', 'integer', 'min:0'],
            'midi' => ['required', 'file', 'max:10240'],
        ]);

        $file = $request->file('midi');
        $ext = strtolower($file->getClientOriginalExtension());
        if (! in_array($ext, ['mid', 'midi'], true)) {
            return response()->json([
                'message' => 'Only .mid or .midi files are supported.',
            ], 422);
        }

        $path = Storage::disk('public')->putFile('midis', $file);

        $song = Song::create([
            'user_id' => $request->user()?->id,
            'title' => $validated['title'],
            'artist' => $validated['artist'] ?? null,
            'instrument' => $validated['instrument'] ?? 'piano',
            'midi_path' => $path,
            'bpm' => $validated['bpm'] ?? 120,
            'duration_ms' => $validated['duration_ms'] ?? 0,
        ]);

        return response()->json([
            'id' => $song->id,
            'user_id' => $song->user_id,
            'title' => $song->title,
            'artist' => $song->artist,
            'instrument' => $song->instrument,
            'bpm' => $song->bpm,
            'duration_ms' => $song->duration_ms,
            'plays_count' => 0,
            'is_favorite' => false,
            'best_score' => null,
            'best_grade' => null,
            'best_accuracy' => null,
            'created_at' => $song->created_at,
        ], 201);
    }

    public function midi(Song $song): StreamedResponse|JsonResponse
    {
        if (! Storage::disk('public')->exists($song->midi_path)) {
            return response()->json(['message' => 'MIDI file not found.'], 404);
        }

        return Storage::disk('public')->response(
            $song->midi_path,
            basename($song->midi_path),
            ['Content-Type' => 'audio/midi']
        );
    }

    public function destroy(Request $request, Song $song): JsonResponse
    {
        if ($song->user_id !== null && $song->user_id !== $request->user()?->id) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        if ($song->midi_path && Storage::disk('public')->exists($song->midi_path)) {
            Storage::disk('public')->delete($song->midi_path);
        }

        $song->delete();

        return response()->json(['deleted' => true]);
    }

    public function toggleFavorite(Request $request, Song $song): JsonResponse
    {
        $userId = $request->user()->id;

        $existing = Favorite::where('user_id', $userId)
            ->where('song_id', $song->id)
            ->first();

        if ($existing) {
            $existing->delete();
            return response()->json(['is_favorite' => false]);
        }

        Favorite::create([
            'user_id' => $userId,
            'song_id' => $song->id,
            'created_at' => now(),
        ]);

        return response()->json(['is_favorite' => true]);
    }
}
