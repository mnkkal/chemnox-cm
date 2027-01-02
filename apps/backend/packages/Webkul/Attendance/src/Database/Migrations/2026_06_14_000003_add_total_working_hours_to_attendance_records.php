<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_records', function (Blueprint $table) {
            if (! Schema::hasColumn('attendance_records', 'total_working_hours')) {
                $table->decimal('total_working_hours', 8, 2)
                    ->nullable()
                    ->after('total_break_minutes');
            }
        });
    }

    public function down(): void
    {
        Schema::table('attendance_records', function (Blueprint $table) {
            if (Schema::hasColumn('attendance_records', 'total_working_hours')) {
                $table->dropColumn('total_working_hours');
            }
        });
    }
};
