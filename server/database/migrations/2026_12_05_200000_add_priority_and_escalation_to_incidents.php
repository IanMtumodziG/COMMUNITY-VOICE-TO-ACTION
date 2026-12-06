<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('incidents', function (Blueprint $table) {
            $table->string('priority', 20)->default('normal')->after('response_status');
            $table->timestamp('escalated_at')->nullable()->after('assigned_at');
            $table->string('escalation_reason', 500)->nullable()->after('escalated_at');
            $table->timestamp('acknowledgement_deadline')->nullable()->after('escalation_reason');
            $table->timestamp('resolution_deadline')->nullable()->after('acknowledgement_deadline');

            $table->index('priority');
        });
    }

    public function down(): void
    {
        Schema::table('incidents', function (Blueprint $table) {
            $table->dropColumn([
                'priority',
                'escalated_at',
                'escalation_reason',
                'acknowledgement_deadline',
                'resolution_deadline',
            ]);
        });
    }
};
