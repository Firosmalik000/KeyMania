<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('song_progressions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('song_id')->nullable()->constrained('songs')->nullOnDelete();
            $table->string('song_key', 128);
            $table->unsignedTinyInteger('stars')->default(0);
            $table->decimal('mastery', 5, 1)->default(0);
            $table->decimal('best_accuracy', 5, 2)->default(0);
            $table->unsignedBigInteger('best_score')->default(0);
            $table->unsignedInteger('plays')->default(0);
            $table->timestamps();

            $table->unique(['user_id', 'song_key']);
            $table->index(['user_id', 'song_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('song_progressions');
    }
};
