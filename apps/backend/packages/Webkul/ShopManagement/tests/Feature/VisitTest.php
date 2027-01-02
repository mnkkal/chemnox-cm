<?php

use Webkul\ShopManagement\Models\Shop;
use Webkul\ShopManagement\Models\Visit;
use Webkul\User\Models\Admin;

use function Pest\Laravel\get;

beforeEach(function () {
    $this->admin = Admin::factory()->create();
    $this->actingAs($this->admin, 'admin');
});

it('can list visits', function () {
    $shop = Shop::factory()->create(['created_by' => $this->admin->id]);
    Visit::factory()->count(2)->create([
        'shop_id' => $shop->id,
        'user_id' => $this->admin->id,
    ]);

    get(route('admin.shop-management.visit.index'))
        ->assertOk();
});

it('can show a visit', function () {
    $shop = Shop::factory()->create(['created_by' => $this->admin->id]);
    $visit = Visit::factory()->create([
        'shop_id' => $shop->id,
        'user_id' => $this->admin->id,
    ]);

    get(route('admin.shop-management.visit.show', $visit->id))
        ->assertOk();
});

it('returns 404 for non-existent visit', function () {
    get(route('admin.shop-management.visit.show', 99999))
        ->assertNotFound();
});
