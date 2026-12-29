<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('project_inquiries', function (Blueprint $table) {
            $table->string('status', 20)->default('new')->index()->after('ip_address');
            $table->timestamp('read_at')->nullable()->index()->after('status');
            $table->text('notes')->nullable()->after('read_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('project_inquiries', function (Blueprint $table) {
            $table->dropIndex(['status']);
            $table->dropIndex(['read_at']);
            $table->dropColumn(['status', 'read_at', 'notes']);
        });
    }
};
