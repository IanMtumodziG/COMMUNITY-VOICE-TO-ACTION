<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incident_planned_work', function (Blueprint $table) {
            $table->id();
            $table->foreignId('incident_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users');
            $table->text('work_description');
            $table->text('proposed_action')->nullable();
            $table->foreignId('responsible_officer')->nullable()->constrained('users');
            $table->date('expected_start_date')->nullable();
            $table->date('expected_completion_date')->nullable();
            $table->text('resources')->nullable();
            $table->text('planning_notes')->nullable();
            $table->string('approval_status', 30)->default('draft');
            $table->foreignId('approved_by')->nullable()->constrained('users');
            $table->timestamp('approved_at')->nullable();
            $table->string('visibility', 10)->default('internal');
            $table->timestamps();

            $table->index(['incident_id', 'approval_status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incident_planned_work');
    }
};
