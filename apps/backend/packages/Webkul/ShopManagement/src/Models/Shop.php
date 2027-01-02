<?php

namespace Webkul\ShopManagement\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Webkul\ShopManagement\Database\Factories\ShopFactory;
use Webkul\User\Models\Admin;

class Shop extends Model
{
    use HasFactory;

    protected static function newFactory(): ShopFactory
    {
        return ShopFactory::new();
    }

    protected $table = 'shops';

    protected $fillable = [
        'name',
        'mobile',
        'address',
        'latitude',
        'longitude',
        'gps_address',
        'status',
        'created_by',
    ];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
    ];

    public function creator()
    {
        return $this->belongsTo(Admin::class, 'created_by');
    }

    public function visits()
    {
        return $this->hasMany(Visit::class);
    }

    public function latestVisit()
    {
        return $this->hasOne(Visit::class)->latestOfMany();
    }
}
