<?php

namespace Webkul\PaymentCollection\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Webkul\PaymentCollection\Database\Factories\PaymentFactory;
use Webkul\Sales\Models\Order;
use Webkul\ShopManagement\Models\Shop;
use Webkul\User\Models\Admin;

class Payment extends Model
{
    use HasFactory;

    protected static function newFactory(): PaymentFactory
    {
        return PaymentFactory::new();
    }

    protected $table = 'payments';

    protected $fillable = [
        'order_id',
        'shop_id',
        'collected_by',
        'amount',
        'payment_mode',
        'reference_no',
        'payment_date',
        'notes',
    ];

    protected $casts = [
        'payment_date' => 'date',
        'amount' => 'float',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function shop()
    {
        return $this->belongsTo(Shop::class);
    }

    public function collector()
    {
        return $this->belongsTo(Admin::class, 'collected_by');
    }
}
