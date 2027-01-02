<?php

namespace Webkul\Attendance\Providers;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class AttendanceServiceProvider extends ServiceProvider
{
    public function boot()
    {
        $this->loadMigrationsFrom(__DIR__.'/../Database/Migrations');
        $this->loadViewsFrom(__DIR__.'/../Resources/views', 'attendance');

        $this->loadTranslationsFrom(__DIR__.'/../Resources/lang', 'attendance');

        $this->loadRoutes();
        $this->publishes([
            __DIR__.'/../Resources/assets' => public_path('vendor/webkul/attendance'),
        ], 'attendance-assets');

        // Merge menu configuration
        $this->mergeConfigFrom(
            dirname(__DIR__).'/Config/menu.php',
            'menu.admin'
        );
    }

    public function register()
    {
        // Merge ACL configuration
        $this->mergeConfigFrom(
            dirname(__DIR__).'/Config/acl.php',
            'acl'
        );
    }

    private function loadRoutes()
    {
        // Admin routes (both employee and manager routes)
        if (file_exists(__DIR__.'/../Routes/admin.php')) {
            Route::middleware(['web', 'admin'])
                ->namespace('Webkul\Attendance\Http\Controllers\Admin')
                ->group(__DIR__.'/../Routes/admin.php');
        }
    }
}
