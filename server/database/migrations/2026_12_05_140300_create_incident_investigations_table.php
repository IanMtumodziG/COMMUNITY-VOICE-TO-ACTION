<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incident_investigations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('incident_id')->constrained()->cascadeOnDelete();
            $table->foreignId('investigating_officer')->constrained('users');
            $table->text('summary');
            $table->text('findings')->nullable();
            $table->string('status', 30)->default('in_progress');
            $table->string('visibility', 10)->default('internal');
            $table->text('internal_notes')->nullable();
            $table->date('investigation_date')->nullable();
            $table->timestamps();

            $table->index(['incident_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incident_investigations');
    }
};
