<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    $gameIndex = public_path('game/index.html');

    abort_unless(is_file($gameIndex), 503, 'Game assets are not built yet. Run: cd frontend && npm run build');

    return response()->file($gameIndex);
});

Route::get('/game', fn () => redirect('/'));
