<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incident_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('incident_id')->constrained()->cascadeOnDelete();
            $table->foreignId('report_id')->constrained()->cascadeOnDelete();
            $table->foreignId('linked_by')->constrained('users');
            $table->text('link_reason');
            $table->boolean('active')->default(true);
            $table->timestamps();

            $table->unique(['incident_id', 'report_id']);
            $table->index('report_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incident_reports');
    }
};
