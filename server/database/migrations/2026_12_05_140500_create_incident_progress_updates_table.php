<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incident_progress_updates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('incident_id')->constrained()->cascadeOnDelete();
            $table->foreignId('updated_by')->constrained('users');
            $table->text('progress_summary');
            $table->text('work_completed')->nullable();
            $table->text('challenges')->nullable();
            $table->text('next_steps')->nullable();
            $table->date('expected_completion_date')->nullable();
            $table->string('progress_status', 30)->default('in_progress');
            $table->string('visibility', 10)->default('internal');
            $table->timestamps();

            $table->index(['incident_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incident_progress_updates');
    }
};
