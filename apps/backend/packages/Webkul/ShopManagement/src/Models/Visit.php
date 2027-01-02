<?php

namespace Webkul\ShopManagement\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Webkul\ShopManagement\Database\Factories\VisitFactory;
use Webkul\User\Models\Admin;

class Visit extends Model
{
    use HasFactory;

    protected static function newFactory(): VisitFactory
    {
        return VisitFactory::new();
    }

    protected $table = 'visits';

    protected $fillable = [
        'shop_id',
        'user_id',
        'check_in_time',
        'check_out_time',
        'check_in_latitude',
        'check_in_longitude',
        'check_out_latitude',
        'check_out_longitude',
        'notes',
        'visit_date',
    ];

    protected $casts = [
        'check_in_time' => 'datetime',
        'check_out_time' => 'datetime',
        'visit_date' => 'date',
    ];

    public function shop()
    {
        return $this->belongsTo(Shop::class);
    }

    public function user()
    {
        return $this->belongsTo(Admin::class, 'user_id');
    }
}
