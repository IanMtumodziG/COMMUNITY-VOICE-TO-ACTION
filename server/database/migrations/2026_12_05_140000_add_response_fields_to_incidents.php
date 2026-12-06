<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('incidents', function (Blueprint $table) {
            $table->string('response_status', 40)->default('awaiting_acknowledgement')->after('status');
            $table->foreignId('acknowledged_by')->nullable()->after('response_status')->constrained('users');
            $table->timestamp('acknowledged_at')->nullable()->after('acknowledged_by');
            $table->foreignId('assigned_to')->nullable()->after('acknowledged_at')->constrained('users');
            $table->foreignId('assigned_by')->nullable()->after('assigned_to')->constrained('users');
            $table->timestamp('assigned_at')->nullable()->after('assigned_by');

            $table->index('response_status');
        });
    }

    public function down(): void
    {
        Schema::table('incidents', function (Blueprint $table) {
            $table->dropForeign(['acknowledged_by']);
            $table->dropForeign(['assigned_to']);
            $table->dropForeign(['assigned_by']);
            $table->dropColumn([
                'response_status', 'acknowledged_by', 'acknowledged_at',
                'assigned_to', 'assigned_by', 'assigned_at',
            ]);
        });
    }
};
