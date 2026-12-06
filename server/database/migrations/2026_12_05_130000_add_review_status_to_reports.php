<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->string('review_status', 30)->default('pending')->after('status');
            $table->unsignedBigInteger('incident_id')->nullable()->after('review_status');
            $table->unsignedInteger('version')->default(1)->after('idempotency_key');

            $table->index('review_status');
            $table->index('incident_id');
        });
    }

    public function down(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->dropIndex(['review_status']);
            $table->dropIndex(['incident_id']);
            $table->dropColumn(['review_status', 'incident_id', 'version']);
        });
    }
};
