<?php

use Illuminate\Support\Facades\Route;
use Webkul\ShopManagement\Http\Controllers\Admin\ShopController;
use Webkul\ShopManagement\Http\Controllers\Admin\VisitController;

Route::group([
    'middleware' => ['web', 'admin'],
], function () {

    Route::prefix('admin/shop-management')
        ->group(function () {

            Route::prefix('shops')
                ->controller(ShopController::class)
                ->group(function () {

                    Route::get('', 'index')
                        ->name('admin.shop-management.shop.index');

                    Route::get('/create', 'create')
                        ->name('admin.shop-management.shop.create');

                    Route::post('/store', 'store')
                        ->name('admin.shop-management.shop.store');

                    Route::get('/edit/{id}', 'edit')
                        ->name('admin.shop-management.shop.edit');

                    Route::post('/update/{id}', 'update')
                        ->name('admin.shop-management.shop.update');

                    Route::delete('/delete/{id}', 'destroy')
                        ->name('admin.shop-management.shop.delete');
                });

            Route::prefix('visits')
                ->controller(VisitController::class)
                ->group(function () {

                    Route::get('', 'index')
                        ->name('admin.shop-management.visit.index');

                    Route::get('/{id}', 'show')
                        ->name('admin.shop-management.visit.show');
                });
        });
});
