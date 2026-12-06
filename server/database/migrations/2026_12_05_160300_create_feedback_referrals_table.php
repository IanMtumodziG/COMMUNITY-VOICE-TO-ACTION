<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('feedback_referrals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('feedback_id')->constrained('resolution_feedback')->cascadeOnDelete();
            $table->foreignId('incident_id')->constrained()->cascadeOnDelete();
            $table->foreignId('resolution_id')->constrained('incident_resolutions')->cascadeOnDelete();
            $table->text('reason');
            $table->foreignId('referred_by')->constrained('users')->cascadeOnDelete();
            $table->string('referral_status', 20)->default('open'); // open, acknowledged, in_progress, resolved, closed
            $table->timestamps();

            $table->index(['incident_id', 'referral_status']);
            $table->index('feedback_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('feedback_referrals');
    }
};
