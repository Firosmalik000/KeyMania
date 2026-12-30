<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SongProgression;
use App\Models\UserProgression;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProgressionController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $progression = $this->getOrCreate($request->user()->id);
        $this->resetDailyIfNeeded($progression);

        return response()->json($this->serialize($progression));
    }

    public function storeSession(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'song_key' => ['required', 'string', 'max:128'],
            'song_id' => ['nullable', 'integer', 'exists:songs,id'],
            'score' => ['required', 'integer', 'min:0'],
            'accuracy' => ['required', 'numeric', 'min:0', 'max:100'],
            'duration_ms' => ['required', 'integer', 'min:0'],
        ]);

        $result = DB::transaction(function () use ($request, $validated) {
            $progression = $this->getOrCreate($request->user()->id, true);
            $this->resetDailyIfNeeded($progression);

            $accuracy = (float) $validated['accuracy'];
            $stars = $this->starsFromAccuracy($accuracy);
            $xpEarned = max(10, (int) round(50 + ($accuracy * 0.5) + ($stars * 25)));
            $today = Carbon::today();
            $lastPractice = $progression->last_practice_date;

            if (! $lastPractice || ! $lastPractice->isSameDay($today)) {
                $progression->streak = $lastPractice?->isSameDay($today->copy()->subDay())
                    ? $progression->streak + 1
                    : 1;
                $progression->last_practice_date = $today;
            }

            $progression->xp += $xpEarned;
            $progression->level = $this->levelFromXp($progression->xp);
            $progression->practiced_minutes_today = min(
                $progression->daily_goal_minutes,
                $progression->practiced_minutes_today + max(1, (int) ceil($validated['duration_ms'] / 60000))
            );
            $progression->save();

            $songProgress = SongProgression::firstOrNew([
                'user_id' => $request->user()->id,
                'song_key' => $validated['song_key'],
            ]);
            $songProgress->song_id = $validated['song_id'] ?? $songProgress->song_id;
            $songProgress->stars = max($songProgress->stars ?? 0, $stars);
            $songProgress->mastery = max((float) ($songProgress->mastery ?? 0), $accuracy);
            $songProgress->best_accuracy = max((float) ($songProgress->best_accuracy ?? 0), $accuracy);
            $songProgress->best_score = max((int) ($songProgress->best_score ?? 0), (int) $validated['score']);
            $songProgress->plays = ((int) ($songProgress->plays ?? 0)) + 1;
            $songProgress->save();

            return [$progression, $songProgress, $xpEarned, $stars];
        });

        return response()->json([
            'progression' => $this->serialize($result[0]),
            'xp_earned' => $result[2],
            'stars' => $result[3],
            'song_progress' => $result[1],
        ]);
    }

    private function getOrCreate(int $userId, bool $lock = false): UserProgression
    {
        $query = UserProgression::query();
        if ($lock) $query->lockForUpdate();

        $progression = $query->firstOrCreate(
            ['user_id' => $userId],
            [
                'xp' => 0,
                'level' => 1,
                'streak' => 0,
                'daily_goal_minutes' => 10,
                'practiced_minutes_today' => 0,
                'practice_date' => Carbon::today(),
            ]
        );

        $defaults = [
            'xp' => 0,
            'level' => 1,
            'streak' => 0,
            'daily_goal_minutes' => 10,
            'practiced_minutes_today' => 0,
        ];

        foreach ($defaults as $field => $default) {
            if ($progression->{$field} === null) {
                $progression->{$field} = $default;
            }
        }

        if ($progression->isDirty()) {
            $progression->save();
        }

        return $progression;
    }

    private function resetDailyIfNeeded(UserProgression $progression): void
    {
        if (! $progression->practice_date?->isSameDay(Carbon::today())) {
            $progression->practiced_minutes_today = 0;
            $progression->practice_date = Carbon::today();
            $progression->save();
        }
    }

    private function serialize(UserProgression $progression): array
    {
        $songs = SongProgression::where('user_id', $progression->user_id)
            ->get()
            ->mapWithKeys(fn (SongProgression $song) => [$song->song_key => [
                'stars' => $song->stars,
                'mastery' => $song->mastery,
                'bestAccuracy' => $song->best_accuracy,
                'bestScore' => $song->best_score,
                'plays' => $song->plays,
            ]])
            ->all();

        return [
            'xp' => $progression->xp,
            'level' => $progression->level,
            'streak' => $progression->streak,
            'dailyGoalMinutes' => $progression->daily_goal_minutes,
            'practicedMinutesToday' => $progression->practiced_minutes_today,
            'practiceDate' => $progression->practice_date?->format('Y-m-d'),
            'songs' => $songs,
        ];
    }

    private function starsFromAccuracy(float $accuracy): int
    {
        return $accuracy >= 95 ? 3 : ($accuracy >= 85 ? 2 : ($accuracy >= 70 ? 1 : 0));
    }

    private function levelFromXp(int $xp): int
    {
        return max(1, (int) floor(sqrt(max(0, $xp) / 100)) + 1);
    }
}
