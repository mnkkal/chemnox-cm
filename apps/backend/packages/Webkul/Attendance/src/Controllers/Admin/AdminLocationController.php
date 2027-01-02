<?php

namespace Webkul\Attendance\Controllers\Admin;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Webkul\Admin\Http\Controllers\Controller;
use Webkul\Attendance\Models\AttendanceRecord;
use Webkul\Attendance\Models\LocationTrack;
use Webkul\User\Models\Admin;

class AdminLocationController extends Controller
{
    /**
     * Display the admin tracking dashboard
     *
     * @return View
     */
    public function index()
    {
        if (! bouncer()->hasPermission('attendance.view_live')) {
            return redirect()->route('admin.dashboard.index');
        }

        return view('attendance::admin.tracking');
    }

    /**
     * Get list of all employees with today's status
     */
    public function getEmployees()
    {
        // Using bouncer() helper function
        if (! bouncer()->hasPermission('attendance.view_live')) {
            return redirect()->route('admin.dashboard.index');
        }

        $employees = Admin::all();
        $today = Carbon::today();

        $result = [];
        foreach ($employees as $employee) {
            $attendance = AttendanceRecord::where('user_id', $employee->id)
                ->where('attendance_date', $today)
                ->first();

            $lastLocation = LocationTrack::where('user_id', $employee->id)
                ->latest('tracked_at')
                ->first();

            $result[] = [
                'id' => $employee->id,
                'name' => $employee->name,
                'email' => $employee->email,
                'status' => $attendance ? $attendance->status : 'not_started',
                'working_hours' => $attendance ? $attendance->total_working_hours : 0,
                'current_location' => $lastLocation ? [
                    'lat' => $lastLocation->latitude,
                    'lng' => $lastLocation->longitude,
                    'tracked_at' => $lastLocation->tracked_at,
                    'is_fake' => $lastLocation->is_fake,
                ] : null,
                'fake_gps_detected' => $attendance ? $attendance->fake_gps_detected : false,
            ];
        }

        return response()->json($result);
    }

    /**
     * Get live location of a specific employee
     */
    public function getLiveLocation($userId)
    {
        if (! bouncer()->hasPermission('attendance.view_live')) {
            return redirect()->route('admin.dashboard.index');
        }

        $lastLocation = LocationTrack::where('user_id', $userId)
            ->latest('tracked_at')
            ->first();

        if (! $lastLocation) {
            return response()->json(['error' => 'No location data'], 404);
        }

        return response()->json([
            'latitude' => $lastLocation->latitude,
            'longitude' => $lastLocation->longitude,
            'tracked_at' => $lastLocation->tracked_at,
            'is_fake' => $lastLocation->is_fake,
        ]);
    }

    /**
     * Get route history for an employee on a specific date
     */
    public function getRouteHistory(Request $request, $userId)
    {
        if (! bouncer()->hasPermission('attendance.view_history')) {
            return redirect()->route('admin.dashboard.index');
        }

        $date = $request->get('date', Carbon::today()->toDateString());

        $locations = LocationTrack::where('user_id', $userId)
            ->whereDate('tracked_at', $date)
            ->orderBy('tracked_at', 'asc')
            ->get();

        $attendance = AttendanceRecord::where('user_id', $userId)
            ->whereDate('attendance_date', $date)
            ->first();

        return response()->json([
            'locations' => $locations,
            'attendance' => $attendance ? [
                'start_time' => $attendance->day_start_time,
                'end_time' => $attendance->day_end_time,
                'total_hours' => $attendance->total_working_hours,
                'break_minutes' => $attendance->total_break_minutes,
            ] : null,
        ]);
    }

    /**
     * Get fake GPS alerts
     */
    public function getFakeAlerts()
    {
        if (! bouncer()->hasPermission('attendance.view_alerts')) {
            return redirect()->route('admin.dashboard.index');
        }

        $alerts = LocationTrack::where('is_fake', true)
            ->with('user')
            ->latest('tracked_at')
            ->limit(50)
            ->get();

        return response()->json($alerts);
    }

    /**
     * Export attendance report
     */
    public function exportReport(Request $request)
    {
        if (! bouncer()->hasPermission('attendance.view_history')) {
            return redirect()->route('admin.dashboard.index');
        }

        $date = $request->get('date', Carbon::today()->toDateString());

        $records = AttendanceRecord::with('user')
            ->whereDate('attendance_date', $date)
            ->get();

        $csv = "Employee,Date,Start Time,End Time,Total Hours,Break Minutes,Fake GPS\n";

        foreach ($records as $record) {
            $csv .= sprintf(
                "%s,%s,%s,%s,%s,%s,%s\n",
                $record->user->name,
                $record->attendance_date,
                $record->day_start_time,
                $record->day_end_time ?? 'Not ended',
                $record->total_working_hours,
                $record->total_break_minutes,
                $record->fake_gps_detected ? 'Yes' : 'No'
            );
        }

        return response($csv)
            ->header('Content-Type', 'text/csv')
            ->header('Content-Disposition', "attachment; filename=attendance-{$date}.csv");
    }
}
