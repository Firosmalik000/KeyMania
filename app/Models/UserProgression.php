<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UserProgression extends Model
{
    protected $fillable = [
        'user_id',
        'xp',
        'level',
        'streak',
        'daily_goal_minutes',
        'practiced_minutes_today',
        'practice_date',
        'last_practice_date',
    ];

    protected $casts = [
        'xp' => 'integer',
        'level' => 'integer',
        'streak' => 'integer',
        'daily_goal_minutes' => 'integer',
        'practiced_minutes_today' => 'integer',
        'practice_date' => 'date:Y-m-d',
        'last_practice_date' => 'date:Y-m-d',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function songs(): HasMany
    {
        return $this->hasMany(SongProgression::class, 'user_id', 'user_id');
    }
}
