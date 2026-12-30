<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Score extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'song_id',
        'instrument',
        'mode',
        'speed_rate',
        'score',
        'accuracy',
        'max_combo',
        'perfect_count',
        'good_count',
        'miss_count',
        'grade',
        'played_at',
    ];

    protected $casts = [
        'speed_rate' => 'float',
        'score' => 'integer',
        'accuracy' => 'float',
        'max_combo' => 'integer',
        'perfect_count' => 'integer',
        'good_count' => 'integer',
        'miss_count' => 'integer',
        'played_at' => 'datetime',
    ];

    public function song(): BelongsTo
    {
        return $this->belongsTo(Song::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
