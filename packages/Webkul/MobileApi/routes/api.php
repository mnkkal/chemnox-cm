<?php

use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Webkul\MobileApi\Http\Controllers\AttendanceController;
use Webkul\MobileApi\Http\Controllers\AuthController;
use Webkul\MobileApi\Http\Controllers\CustomerController;
use Webkul\MobileApi\Http\Controllers\ExpenseController;
use Webkul\MobileApi\Http\Controllers\FieldOfficerController;
use Webkul\MobileApi\Http\Controllers\GtinController;
use Webkul\MobileApi\Http\Controllers\OrderController;
use Webkul\MobileApi\Http\Controllers\PaymentController;
use Webkul\MobileApi\Http\Controllers\ProductController;
use Webkul\MobileApi\Http\Controllers\RoleManagementController;
use Webkul\MobileApi\Http\Controllers\ShopController;
use Webkul\MobileApi\Http\Controllers\SyncController;
use Webkul\MobileApi\Http\Controllers\TaskController;
use Webkul\MobileApi\Http\Controllers\UserManagementController;
use Webkul\MobileApi\Http\Controllers\VisitController;

/*
|--------------------------------------------------------------------------
| Mobile API v1 Routes
|--------------------------------------------------------------------------
|
| All endpoints are prefixed with /api/v1
| Protected routes use Sanctum token auth
|
*/

// Public routes
Route::post('/auth/login', [AuthController::class, 'login']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {

    // User Management & Team Directory
    Route::get('/users', [UserManagementController::class, 'index']);
    Route::post('/users', [UserManagementController::class, 'store']);
    Route::match(['put', 'patch'], '/users/{id}', [UserManagementController::class, 'update']);
    Route::delete('/users/{id}', [UserManagementController::class, 'destroy']);

    // Role & Permission Management
    Route::get('/roles', [RoleManagementController::class, 'index']);
    Route::get('/roles/permissions', [RoleManagementController::class, 'permissions']);
    Route::post('/roles', [RoleManagementController::class, 'store']);
    Route::match(['put', 'patch'], '/roles/{id}', [RoleManagementController::class, 'update']);
    Route::delete('/roles/{id}', [RoleManagementController::class, 'destroy']);

    // Auth
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);

    // Attendance
    Route::get('/attendance/status', [AttendanceController::class, 'status']);
    Route::post('/attendance/start', [AttendanceController::class, 'startDay']);
    Route::post('/attendance/end', [AttendanceController::class, 'endDay']);
    Route::post('/attendance/break/start', [AttendanceController::class, 'breakStart']);
    Route::post('/attendance/break/end', [AttendanceController::class, 'breakEnd']);
    Route::get('/attendance/history', [AttendanceController::class, 'history']);
    Route::post('/attendance/track', [AttendanceController::class, 'trackLocation']);

    // Tasks
    Route::get('/tasks', [TaskController::class, 'index']);
    Route::post('/tasks', [TaskController::class, 'createTask']);
    Route::match(['put', 'patch'], '/tasks/{id}', [TaskController::class, 'update']);
    Route::post('/tasks/{id}/status', [TaskController::class, 'updateStatus']);

    // Product Demos
    Route::get('/product-demos', [TaskController::class, 'productDemos']);
    Route::post('/product-demos', [TaskController::class, 'store']);

    // Expenses
    Route::get('/expenses', [ExpenseController::class, 'index']);
    Route::post('/expenses', [ExpenseController::class, 'store']);

    // Shops
    Route::get('/shops', [ShopController::class, 'index']);
    Route::post('/shops', [ShopController::class, 'store']);

    // Visits
    Route::post('/visits/checkin', [VisitController::class, 'checkIn']);
    Route::post('/visits/checkout', [VisitController::class, 'checkOut']);

    // Orders
    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{id}', [OrderController::class, 'show']);
    Route::match(['put', 'patch'], '/orders/{id}', [OrderController::class, 'update']);

    // Payments
    Route::post('/payments', [PaymentController::class, 'store']);
    Route::get('/payments/ledger/{shopId}', [PaymentController::class, 'dealerLedger']);

    // Products
    Route::get('/products', [ProductController::class, 'index']);
    Route::get('/products/search', [ProductController::class, 'search']);
    Route::get('/products/{id}/batches', [ProductController::class, 'batches']);

    // GTIN / Barcode
    Route::get('/gtin/{code}', [GtinController::class, 'show']);
    Route::post('/gtin', [GtinController::class, 'store']);

    // Customers
    Route::get('/customers/search', [CustomerController::class, 'search']);

    // Field Officers
    Route::get('/field-officers/locations', [FieldOfficerController::class, 'locations']);

    // Offline Sync
    Route::post('/sync', [SyncController::class, 'sync']);

    // Dollar Connect 90+ Days Overdue (OD) Invoices
    Route::get('/dollar-connect/overdue', function () {
        $user = Auth::user();

        abort_unless(
            $user->role?->permission_type === 'all' || $user->role && $user->hasPermission('dollar_connect'),
            403,
            'This action is unauthorized.'
        );

        $rows = DB::table('dc_bills')
            ->where('bill_type', 'receivable')
            ->where('is_od_90_plus', true)
            ->orderByDesc('days_overdue')
            ->limit(200)
            ->get([
                'inv_no',
                'account_code',
                'account_name',
                'inv_date',
                'due_date',
                'inv_amount',
                'outstanding_amount',
                'days_overdue',
            ]);

        return response()->json([
            'count' => $rows->count(),
            'total_overdue' => round((float) $rows->sum('outstanding_amount'), 2),
            'invoices' => $rows,
        ]);
    });
});
