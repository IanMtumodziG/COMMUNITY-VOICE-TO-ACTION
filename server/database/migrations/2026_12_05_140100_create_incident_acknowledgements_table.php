<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incident_acknowledgements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('incident_id')->constrained()->cascadeOnDelete();
            $table->foreignId('acknowledged_by')->constrained('users');
            $table->text('note')->nullable();
            $table->timestamp('acknowledged_at');
            $table->timestamps();

            $table->unique(['incident_id', 'acknowledged_by']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incident_acknowledgements');
    }
};
