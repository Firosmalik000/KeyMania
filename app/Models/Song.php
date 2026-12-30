<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Song extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'artist',
        'instrument',
        'midi_path',
        'bpm',
        'duration_ms',
    ];

    protected $casts = [
        'bpm' => 'integer',
        'duration_ms' => 'integer',
    ];

    public function scores(): HasMany
    {
        return $this->hasMany(Score::class);
    }

    public function bestScore(): HasOne
    {
        return $this->hasOne(Score::class)->ofMany('score', 'max');
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(Favorite::class);
    }
}
