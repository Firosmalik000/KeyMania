<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Score;
use App\Models\Song;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LeaderboardController extends Controller
{
    /**
     * Global Ranked Leaderboard: sum of each user's personal best score per song.
     */
    public function global(Request $request): JsonResponse
    {
        $instrument = $request->query('instrument', 'piano');

        // Subquery: best score & accuracy per (user_id, song_id)
        $bestPerSong = Score::query()
            ->select([
                'user_id',
                'song_id',
                DB::raw('MAX(score) as best_score'),
                DB::raw('MAX(accuracy) as best_accuracy'),
            ])
            ->whereNotNull('user_id')
            ->when($instrument, fn ($q) => $q->where('instrument', $instrument))
            ->groupBy('user_id', 'song_id');

        $rows = DB::query()
            ->fromSub($bestPerSong, 'bs')
            ->join('users', 'users.id', '=', 'bs.user_id')
            ->select([
                'users.id as user_id',
                'users.name',
                DB::raw('SUM(bs.best_score) as total_score'),
                DB::raw('COUNT(bs.song_id) as songs_played'),
                DB::raw('ROUND(AVG(bs.best_accuracy), 2) as avg_accuracy'),
            ])
            ->groupBy('users.id', 'users.name')
            ->orderByDesc('total_score')
            ->limit(25)
            ->get()
            ->values()
            ->map(function ($row, $idx) {
                return [
                    'rank' => $idx + 1,
                    'user_id' => (int) $row->user_id,
                    'name' => $row->name,
                    'total_score' => (int) $row->total_score,
                    'songs_played' => (int) $row->songs_played,
                    'avg_accuracy' => (float) $row->avg_accuracy,
                ];
            });

        return response()->json($rows);
    }

    /**
     * Per-Song Leaderboard: each player's highest score on the given song.
     */
    public function song(Song $song): JsonResponse
    {
        // Fetch highest score row per user for this song
        $bestScores = Score::query()
            ->with('user:id,name')
            ->where('song_id', $song->id)
            ->whereNotNull('user_id')
            ->orderByDesc('score')
            ->orderByDesc('accuracy')
            ->get()
            ->unique('user_id')
            ->take(25)
            ->values()
            ->map(function (Score $score, $idx) {
                return [
                    'rank' => $idx + 1,
                    'user_id' => $score->user_id,
                    'name' => $score->user?->name ?? 'Player',
                    'score' => $score->score,
                    'accuracy' => $score->accuracy,
                    'max_combo' => $score->max_combo,
                    'grade' => $score->grade,
                    'mode' => $score->mode,
                    'speed_rate' => $score->speed_rate,
                    'played_at' => $score->played_at,
                ];
            });

        return response()->json($bestScores);
    }
}
