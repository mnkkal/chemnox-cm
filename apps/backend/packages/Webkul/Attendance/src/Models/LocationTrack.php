<?php

namespace Webkul\Attendance\Models;

use Illuminate\Database\Eloquent\Model;
use Webkul\Admin\Models\Admin;

class LocationTrack extends Model
{
    protected $table = 'location_tracks';

    protected $fillable = [
        'attendance_record_id', 'user_id', 'tracked_at', 'latitude',
        'longitude', 'address', 'accuracy', 'device_info', 'is_fake',
        'fake_detection_reason',
    ];

    protected $casts = [
        'tracked_at' => 'datetime',
        'is_fake' => 'boolean',
    ];

    public function user()
    {
        return $this->belongsTo(Admin::class, 'user_id');
    }
}
