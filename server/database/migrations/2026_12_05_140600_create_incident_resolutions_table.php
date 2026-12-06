<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incident_resolutions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('incident_id')->constrained()->cascadeOnDelete();
            $table->foreignId('resolved_by')->constrained('users');
            $table->text('resolution_summary');
            $table->text('actions_taken');
            $table->date('resolution_date');
            $table->text('supporting_notes')->nullable();
            $table->string('visibility', 10)->default('public');
            $table->timestamps();

            $table->index('incident_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incident_resolutions');
    }
};
