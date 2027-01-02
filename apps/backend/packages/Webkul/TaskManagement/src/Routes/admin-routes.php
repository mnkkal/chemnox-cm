<?php

use Illuminate\Support\Facades\Route;
use Webkul\TaskManagement\Http\Controllers\Admin\TaskController;

Route::group([
    'middleware' => ['web', 'admin'],
], function () {

    Route::prefix('admin/task-management')
        ->controller(TaskController::class)
        ->group(function () {

            Route::get('', 'index')
                ->name('admin.task-management.index');

            Route::get('/create', 'create')
                ->name('admin.task-management.create');

            Route::post('/store', 'store')
                ->name('admin.task-management.store');

            Route::get('/edit/{id}', 'edit')
                ->name('admin.task-management.edit');

            Route::post('/update/{id}', 'update')
                ->name('admin.task-management.update');

            Route::delete('/delete/{id}', 'destroy')
                ->name('admin.task-management.delete');

            Route::post('/status/{id}', 'updateStatus')
                ->name('admin.task-management.status');
        });
});
