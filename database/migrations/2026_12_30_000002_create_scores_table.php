<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('scores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('song_id')->constrained('songs')->cascadeOnDelete();
            $table->enum('mode', ['rhythm', 'wait'])->default('rhythm');
            $table->decimal('speed_rate', 3, 2)->default(1.00);
            $table->integer('score');
            $table->decimal('accuracy', 5, 2);
            $table->integer('max_combo')->default(0);
            $table->integer('perfect_count')->default(0);
            $table->integer('good_count')->default(0);
            $table->integer('miss_count')->default(0);
            $table->string('grade', 2);
            $table->timestamp('played_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('scores');
    }
};
