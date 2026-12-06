<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('feedback_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('feedback_id')->constrained('resolution_feedback')->cascadeOnDelete();
            $table->foreignId('moderator_id')->constrained('users')->cascadeOnDelete();
            $table->string('decision', 30); // acknowledged, clarification_requested, referred, flagged, closed
            $table->text('notes')->nullable();
            $table->string('previous_review_status', 30);
            $table->string('new_review_status', 30);
            $table->timestamp('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('feedback_reviews');
    }
};
