<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Score;
use App\Models\Song;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ScoreController extends Controller
{
    public function index(Request $request, Song $song): JsonResponse
    {
        $userId = $request->user()?->id;

        $scores = $song->scores()
            ->when($userId, fn ($q) => $q->where('user_id', $userId))
            ->orderByDesc('played_at')
            ->limit(50)
            ->get();

        return response()->json($scores);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'song_id' => ['required', 'integer', 'exists:songs,id'],
            'instrument' => ['nullable', 'string', 'in:piano,guitar,bass'],
            'mode' => ['required', 'in:rhythm,wait'],
            'speed_rate' => ['required', 'numeric', 'min:0.25', 'max:1.50'],
            'score' => ['required', 'integer', 'min:0'],
            'accuracy' => ['required', 'numeric', 'min:0', 'max:100'],
            'max_combo' => ['required', 'integer', 'min:0'],
            'perfect_count' => ['required', 'integer', 'min:0'],
            'good_count' => ['required', 'integer', 'min:0'],
            'miss_count' => ['required', 'integer', 'min:0'],
            'grade' => ['required', 'string', 'in:SS,S,A,B,C,D'],
        ]);

        $score = Score::create([
            ...$validated,
            'instrument' => $validated['instrument'] ?? 'piano',
            'user_id' => $request->user()?->id,
            'played_at' => now(),
        ]);

        return response()->json($score, 201);
    }
}
