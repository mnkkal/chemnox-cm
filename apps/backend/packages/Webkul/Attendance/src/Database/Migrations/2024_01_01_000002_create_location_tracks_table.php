<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateLocationTracksTable extends Migration
{
    public function up()
    {
        if (! Schema::hasTable('location_tracks')) {
            Schema::create('location_tracks', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('attendance_record_id');
                // FIXED: Use unsignedInteger to match admins.id
                $table->unsignedInteger('user_id');
                $table->timestamp('tracked_at');
                $table->decimal('latitude', 10, 8);
                $table->decimal('longitude', 11, 8);
                $table->string('address')->nullable();
                $table->decimal('accuracy', 10, 2)->nullable();
                $table->text('device_info')->nullable();
                $table->boolean('is_fake')->default(false);
                $table->string('fake_detection_reason')->nullable();
                $table->timestamps();

                // Add indexes
                $table->index(['user_id', 'tracked_at']);
                $table->index('is_fake');
                $table->index('tracked_at');
                $table->index('attendance_record_id');
                $table->index('user_id');

                // Add foreign key constraints (now compatible!)
                $table->foreign('attendance_record_id')
                    ->references('id')
                    ->on('attendance_records')
                    ->onDelete('cascade');

                $table->foreign('user_id')
                    ->references('id')
                    ->on('admins')
                    ->onDelete('cascade');
            });
        }
    }

    public function down()
    {
        Schema::dropIfExists('location_tracks');
    }
}
