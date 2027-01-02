<?php

namespace Webkul\Attendance\Models;

use Illuminate\Database\Eloquent\Model;
use Webkul\User\Models\Admin;

class AttendanceRecord extends Model
{
    protected $table = 'attendance_records';

    protected $fillable = [
        'user_id', 'attendance_date', 'day_start_time', 'day_start_location',
        'day_end_time', 'day_end_location', 'status', 'total_break_minutes',
        'breaks', 'fake_gps_detected', 'fake_gps_reason',
    ];

    protected $casts = [
        'day_start_location' => 'array',
        'day_end_location' => 'array',
        'breaks' => 'array',
        'attendance_date' => 'date',
        'day_start_time' => 'datetime',
        'day_end_time' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(Admin::class, 'user_id');
    }

    public function locationTracks()
    {
        return $this->hasMany(LocationTrack::class);
    }

    public function getTotalWorkingHoursAttribute()
    {
        if (! $this->day_start_time) {
            return 0;
        }
        $endTime = $this->day_end_time ?? now();
        $totalMinutes = $endTime->diffInMinutes($this->day_start_time);

        return round(($totalMinutes - ($this->total_break_minutes ?? 0)) / 60, 2);
    }
}
