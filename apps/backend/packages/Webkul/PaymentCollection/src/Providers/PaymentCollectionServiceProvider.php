<?php

namespace Webkul\PaymentCollection\Providers;

use Illuminate\Support\ServiceProvider;

class PaymentCollectionServiceProvider extends ServiceProvider
{
    public function boot()
    {
        $this->loadMigrationsFrom(__DIR__.'/../Database/Migrations');

        $this->loadViewsFrom(__DIR__.'/../Resources/views', 'paymentcollection');

        $this->loadTranslationsFrom(__DIR__.'/../Resources/lang', 'paymentcollection');

        $this->loadRoutesFrom(__DIR__.'/../Routes/admin-routes.php');

        $this->mergeConfigFrom(
            dirname(__DIR__).'/Config/menu.php',
            'menu.admin'
        );
    }

    public function register()
    {
        $this->mergeConfigFrom(
            dirname(__DIR__).'/Config/acl.php',
            'acl'
        );
    }
}
