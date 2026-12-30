<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('songs', function (Blueprint $table) {
            $table->string('instrument', 32)->default('piano')->after('artist');
        });

        Schema::table('scores', function (Blueprint $table) {
            $table->string('instrument', 32)->default('piano')->after('song_id');
        });
    }

    public function down(): void
    {
        Schema::table('scores', function (Blueprint $table) {
            $table->dropColumn('instrument');
        });

        Schema::table('songs', function (Blueprint $table) {
            $table->dropColumn('instrument');
        });
    }
};
