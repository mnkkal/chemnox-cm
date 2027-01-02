<?php

namespace Webkul\ProductTraceability\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Webkul\Product\Models\Product;
use Webkul\ProductTraceability\Database\Factories\ProductBatchFactory;

class ProductBatch extends Model
{
    use HasFactory;

    protected static function newFactory(): ProductBatchFactory
    {
        return ProductBatchFactory::new();
    }

    protected $table = 'product_batches';

    protected $fillable = [
        'product_id',
        'gtin',
        'batch_no',
        'serial_no',
        'manufacturer_date',
        'expiry_date',
        'metadata',
    ];

    protected $casts = [
        'manufacturer_date' => 'date',
        'expiry_date' => 'date',
        'metadata' => 'array',
    ];

    public function product()
    {
        return $this->belongsTo(Product::class);
    }
}
