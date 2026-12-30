<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\LeaderboardController;
use App\Http\Controllers\Api\ProgressionController;
use App\Http\Controllers\Api\ScoreController;
use App\Http\Controllers\Api\SongController;
use Illuminate\Support\Facades\Route;

// Public Auth endpoints
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);

// Protected Auth endpoints
Route::middleware('api.auth')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/songs/{song}/favorite', [SongController::class, 'toggleFavorite']);
    Route::get('/progression', [ProgressionController::class, 'show']);
    Route::post('/progression/sessions', [ProgressionController::class, 'storeSession']);
});

// Songs & Scores (optional auth attaches user_id & personal stats when logged in)
Route::middleware('api.auth:optional')->group(function () {
    Route::get('/songs', [SongController::class, 'index']);
    Route::post('/songs', [SongController::class, 'store']);
    Route::get('/songs/{song}/midi', [SongController::class, 'midi']);
    Route::delete('/songs/{song}', [SongController::class, 'destroy']);

    Route::post('/scores', [ScoreController::class, 'store']);
    Route::get('/songs/{song}/scores', [ScoreController::class, 'index']);

    Route::get('/leaderboard', [LeaderboardController::class, 'global']);
    Route::get('/songs/{song}/leaderboard', [LeaderboardController::class, 'song']);
});
