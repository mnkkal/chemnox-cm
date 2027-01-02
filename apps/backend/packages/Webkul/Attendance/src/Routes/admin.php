<?php

use Illuminate\Support\Facades\Route;
use Webkul\Attendance\Controllers\Admin\AdminLocationController;
use Webkul\Attendance\Controllers\AttendanceController;

// Employee routes (for individual users to clock in/out)
Route::group([
    'prefix' => 'admin/attendance',
    'as' => 'admin.attendance.',
    'middleware' => ['web', 'admin'],
], function () {
    // Employee Dashboard - Clock in/out
    Route::get('/dashboard', [AttendanceController::class, 'index'])->name('dashboard');

    // Employee API endpoints
    Route::get('/status', [AttendanceController::class, 'getStatus'])->name('status');
    Route::post('/start-day', [AttendanceController::class, 'startDay'])->name('start');
    Route::post('/end-day', [AttendanceController::class, 'endDay'])->name('end');
    Route::post('/pause', [AttendanceController::class, 'pauseBreak'])->name('pause');
    Route::post('/resume', [AttendanceController::class, 'resumeBreak'])->name('resume');
    Route::post('/track', [AttendanceController::class, 'trackLocation'])->name('track');

    // Admin/Manager routes (view all employees)
    Route::get('/all-employees', [AdminLocationController::class, 'index'])->name('index');
    Route::get('/employees', [AdminLocationController::class, 'getEmployees'])->name('employees');
    Route::get('/employees/{userId}/live', [AdminLocationController::class, 'getLiveLocation'])->name('live');
    Route::get('/employees/{userId}/route', [AdminLocationController::class, 'getRouteHistory'])->name('route');
    Route::get('/fake-alerts', [AdminLocationController::class, 'getFakeAlerts'])->name('alerts');
    Route::get('/export', [AdminLocationController::class, 'exportReport'])->name('export');
});
