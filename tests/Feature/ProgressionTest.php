<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class ProgressionTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_player_can_read_and_save_progression(): void
    {
        $user = User::factory()->create();
        $plainToken = Str::random(60);
        UserToken::create([
            'user_id' => $user->id,
            'token' => hash('sha256', $plainToken),
        ]);

        $headers = ['Authorization' => "Bearer {$plainToken}"];

        $response = $this->getJson('/api/progression', $headers);
        $response
            ->assertOk()
            ->assertJsonPath('level', 1)
            ->assertJsonPath('xp', 0);

        $this->postJson('/api/progression/sessions', [
            'song_key' => 'demo-progression',
            'score' => 3000,
            'accuracy' => 96,
            'duration_ms' => 21000,
        ], $headers)
            ->assertOk()
            ->assertJsonPath('xp_earned', 173)
            ->assertJsonPath('stars', 3)
            ->assertJsonPath('progression.xp', 173)
            ->assertJsonPath('progression.songs.demo-progression.mastery', 96);
    }
}
