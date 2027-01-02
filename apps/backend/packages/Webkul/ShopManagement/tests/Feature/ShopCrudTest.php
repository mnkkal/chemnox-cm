<?php

use Webkul\ShopManagement\Models\Shop;
use Webkul\User\Models\Admin;

use function Pest\Laravel\delete;
use function Pest\Laravel\get;
use function Pest\Laravel\post;

beforeEach(function () {
    $this->admin = Admin::factory()->create();
    $this->actingAs($this->admin, 'admin');
});

it('can list shops', function () {
    Shop::factory()->count(2)->create(['created_by' => $this->admin->id]);

    get(route('admin.shop-management.shop.index'))
        ->assertOk();
});

it('can show create form', function () {
    get(route('admin.shop-management.shop.create'))
        ->assertOk();
});

it('can create a shop', function () {
    post(route('admin.shop-management.shop.store'), [
        'name' => 'Test Shop',
        'mobile' => '9876543210',
        'address' => '123 Main St',
        'status' => 'active',
    ])->assertRedirect(route('admin.shop-management.shop.index'));

    $this->assertDatabaseHas('shops', [
        'name' => 'Test Shop',
        'created_by' => $this->admin->id,
        'status' => 'active',
    ]);
});

it('validates required name when creating', function () {
    post(route('admin.shop-management.shop.store'), [
        'mobile' => '9876543210',
    ])->assertSessionHasErrors(['name']);
});

it('validates status enum', function () {
    post(route('admin.shop-management.shop.store'), [
        'name' => 'Test',
        'status' => 'invalid',
    ])->assertSessionHasErrors(['status']);
});

it('can update a shop', function () {
    $shop = Shop::factory()->create(['created_by' => $this->admin->id]);

    post(route('admin.shop-management.shop.update', $shop->id), [
        'name' => 'Updated Shop',
        'status' => 'inactive',
    ])->assertRedirect(route('admin.shop-management.shop.index'));

    $this->assertDatabaseHas('shops', [
        'id' => $shop->id,
        'name' => 'Updated Shop',
        'status' => 'inactive',
    ]);
});

it('can delete a shop', function () {
    $shop = Shop::factory()->create(['created_by' => $this->admin->id]);

    delete(route('admin.shop-management.shop.delete', $shop->id))
        ->assertRedirect(route('admin.shop-management.shop.index'));

    $this->assertDatabaseMissing('shops', ['id' => $shop->id]);
});

it('redirects guests to login', function () {
    auth()->logout();

    get(route('admin.shop-management.shop.index'))
        ->assertRedirect();
});
