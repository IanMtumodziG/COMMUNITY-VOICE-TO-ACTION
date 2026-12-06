<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incidents', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 20)->unique();
            $table->string('title', 255);
            $table->foreignId('category_id')->constrained();
            $table->foreignId('community_id')->constrained();
            $table->string('location_description', 500)->nullable();
            $table->text('summary')->nullable();
            $table->string('status', 30)->default('open');
            $table->foreignId('created_by')->constrained('users');
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();

            $table->index('status');
            $table->index('community_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incidents');
    }
};
