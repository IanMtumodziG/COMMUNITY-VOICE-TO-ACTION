<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Guest reporting: make user_id nullable
        Schema::table('reports', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->change();
            $table->string('guest_name', 255)->nullable()->after('contact_info');
            $table->string('guest_phone', 30)->nullable()->after('guest_name');
        });

        // Incident reopening: add reopened_at and reopen_reason
        Schema::table('incidents', function (Blueprint $table) {
            $table->timestamp('reopened_at')->nullable()->after('escalation_reason');
            $table->string('reopen_reason', 500)->nullable()->after('reopened_at');
            $table->unsignedBigInteger('reopened_by')->nullable()->after('reopen_reason');
        });
    }

    public function down(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->dropColumn(['guest_name', 'guest_phone']);
        });

        Schema::table('incidents', function (Blueprint $table) {
            $table->dropColumn(['reopened_at', 'reopen_reason', 'reopened_by']);
        });
    }
};
