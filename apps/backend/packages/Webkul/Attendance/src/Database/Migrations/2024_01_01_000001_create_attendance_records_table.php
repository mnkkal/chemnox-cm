<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateAttendanceRecordsTable extends Migration
{
    public function up()
    {
        if (! Schema::hasTable('attendance_records')) {
            Schema::create('attendance_records', function (Blueprint $table) {
                $table->id();
                // FIXED: Use unsignedInteger to match admins.id (int unsigned)
                $table->unsignedInteger('user_id');
                $table->date('attendance_date');
                $table->timestamp('day_start_time')->nullable();
                $table->json('day_start_location')->nullable();
                $table->timestamp('day_end_time')->nullable();
                $table->json('day_end_location')->nullable();
                $table->enum('status', ['active', 'paused', 'completed'])->default('active');
                $table->integer('total_break_minutes')->default(0);
                $table->json('breaks')->nullable();
                $table->boolean('fake_gps_detected')->default(false);
                $table->string('fake_gps_reason')->nullable();
                $table->timestamps();

                // Add indexes
                $table->index(['user_id', 'attendance_date']);
                $table->index('status');
                $table->index('user_id');

                // Add foreign key constraint (now compatible!)
                $table->foreign('user_id')
                    ->references('id')
                    ->on('admins')
                    ->onDelete('cascade');
            });
        }
    }

    public function down()
    {
        Schema::dropIfExists('attendance_records');
    }
}
