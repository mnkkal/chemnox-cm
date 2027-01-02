<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();

            $table->unsignedInteger('order_id');
            $table->unsignedBigInteger('shop_id')->nullable();
            $table->unsignedInteger('collected_by');

            $table->decimal('amount', 12, 2);
            $table->enum('payment_mode', [
                'cash',
                'upi',
                'bank_transfer',
            ])->default('cash');

            $table->string('reference_no')->nullable();
            $table->date('payment_date');
            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['order_id']);
            $table->index(['shop_id']);
            $table->index(['payment_date']);

            $table->foreign('order_id')
                ->references('id')
                ->on('orders')
                ->onDelete('cascade');

            $table->foreign('shop_id')
                ->references('id')
                ->on('shops')
                ->onDelete('set null');

            $table->foreign('collected_by')
                ->references('id')
                ->on('admins')
                ->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
