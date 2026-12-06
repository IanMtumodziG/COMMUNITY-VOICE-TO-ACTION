<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('resolution_feedback', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();
            $table->foreignId('report_id')->constrained()->cascadeOnDelete();
            $table->foreignId('incident_id')->constrained()->cascadeOnDelete();
            $table->foreignId('resolution_id')->constrained('incident_resolutions')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('outcome', 20); // resolved, unresolved, partly_improved, recurring
            $table->text('explanation')->nullable();
            $table->boolean('is_current')->default(true);
            $table->string('review_status', 30)->default('pending');
            $table->timestamps();

            $table->index(['report_id', 'resolution_id', 'user_id', 'is_current'], 'rf_report_res_user_current');
            $table->index(['incident_id', 'review_status']);
            $table->index(['user_id', 'is_current']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('resolution_feedback');
    }
};
