<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->dropColumn(['title', 'latitude', 'longitude', 'address']);
        });

        Schema::table('reports', function (Blueprint $table) {
            $table->string('landmark', 500)->after('description');
            $table->text('contact_info')->nullable()->after('landmark');
            $table->string('idempotency_key', 64)->nullable()->unique()->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->dropColumn(['landmark', 'contact_info', 'idempotency_key']);
        });

        Schema::table('reports', function (Blueprint $table) {
            $table->string('title', 255)->after('community_id');
            $table->decimal('latitude', 10, 7)->nullable()->after('description');
            $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
            $table->string('address', 500)->nullable()->after('longitude');
        });
    }
};
