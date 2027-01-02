<?php

return [
    [
        'key' => 'shop_management',
        'name' => 'Shop / Dealer',
        'route' => 'admin.shop-management.shop.index',
        'sort' => 3,
    ],
    [
        'key' => 'shop_management.shops',
        'name' => 'Shops',
        'route' => 'admin.shop-management.shop.index',
        'sort' => 1,
    ],
    [
        'key' => 'shop_management.shops.create',
        'name' => 'Create Shop',
        'route' => 'admin.shop-management.shop.create',
        'sort' => 2,
    ],
    [
        'key' => 'shop_management.visits',
        'name' => 'Visits',
        'route' => 'admin.shop-management.visit.index',
        'sort' => 3,
    ],
];
