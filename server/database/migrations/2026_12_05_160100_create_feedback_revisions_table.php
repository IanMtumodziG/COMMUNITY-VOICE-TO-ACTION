<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('feedback_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('original_feedback_id')->constrained('resolution_feedback')->cascadeOnDelete();
            $table->foreignId('previous_feedback_id')->constrained('resolution_feedback')->cascadeOnDelete();
            $table->foreignId('new_feedback_id')->constrained('resolution_feedback')->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->text('revision_reason')->nullable();
            $table->timestamp('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('feedback_revisions');
    }
};
