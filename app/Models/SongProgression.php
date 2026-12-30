<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SongProgression extends Model
{
    protected $fillable = [
        'user_id',
        'song_id',
        'song_key',
        'stars',
        'mastery',
        'best_accuracy',
        'best_score',
        'plays',
    ];

    protected $casts = [
        'stars' => 'integer',
        'mastery' => 'float',
        'best_accuracy' => 'float',
        'best_score' => 'integer',
        'plays' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function song(): BelongsTo
    {
        return $this->belongsTo(Song::class);
    }
}
