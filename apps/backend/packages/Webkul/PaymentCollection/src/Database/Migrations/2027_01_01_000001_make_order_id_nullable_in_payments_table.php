<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Field staff can collect money from a shop without linking it to an order.
     */
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->unsignedInteger('order_id')->nullable()->change();
        });
    }

    public function down(): void
    {
        if (DB::table('payments')->whereNull('order_id')->exists()) {
            throw new RuntimeException('Payments without an order exist. Link them to an order before rolling back.');
        }

        // MySQL refuses to make a column required while a foreign key uses it.
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['order_id']);
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->unsignedInteger('order_id')->nullable(false)->change();
            $table->foreign('order_id')->references('id')->on('orders')->onDelete('cascade');
        });
    }
};
