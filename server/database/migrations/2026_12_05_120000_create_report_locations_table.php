<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('report_locations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('report_id')->constrained()->cascadeOnDelete();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->decimal('accuracy_metres', 8, 2)->nullable();
            $table->enum('source', ['gps', 'map_pin']);
            $table->timestamps();

            $table->unique('report_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('report_locations');
    }
};
