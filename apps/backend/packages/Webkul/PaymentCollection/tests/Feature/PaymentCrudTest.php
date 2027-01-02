<?php

use Webkul\PaymentCollection\Models\Payment;
use Webkul\Sales\Models\Order;
use Webkul\ShopManagement\Models\Shop;
use Webkul\User\Models\Admin;

use function Pest\Laravel\get;
use function Pest\Laravel\post;

beforeEach(function () {
    $this->admin = Admin::factory()->create();
    $this->actingAs($this->admin, 'admin');
});

it('can list payments', function () {
    Payment::factory()->count(2)->create(['collected_by' => $this->admin->id]);

    get(route('admin.payments.index'))
        ->assertOk();
});

it('can show create form with empty state when no eligible orders', function () {
    get(route('admin.payments.create'))
        ->assertOk()
        ->assertSee(trans('paymentcollection::app.no-eligible-orders'));
});

it('shows order dropdown when eligible orders exist', function () {
    $shop = Shop::factory()->create(['created_by' => $this->admin->id]);
    $order = Order::factory()->create(['shop_id' => $shop->id, 'increment_id' => 5001]);

    get(route('admin.payments.create'))
        ->assertOk()
        ->assertSee('#5001')
        ->assertDontSee(trans('paymentcollection::app.no-eligible-orders'));
});

it('excludes orders without shop from create form', function () {
    Shop::factory()->create(['created_by' => $this->admin->id]);
    Order::factory()->create(['shop_id' => null]);

    get(route('admin.payments.create'))
        ->assertOk()
        ->assertSee(trans('paymentcollection::app.no-eligible-orders'));
});

it('can record a payment', function () {
    $shop = Shop::factory()->create(['created_by' => $this->admin->id]);
    $order = Order::factory()->create(['shop_id' => $shop->id]);

    post(route('admin.payments.store'), [
        'order_id' => $order->id,
        'shop_id' => $shop->id,
        'amount' => 5000.00,
        'payment_mode' => 'cash',
        'payment_date' => now()->format('Y-m-d'),
        'notes' => 'Payment received',
    ])->assertRedirect(route('admin.payments.index'));

    $this->assertDatabaseHas('payments', [
        'order_id' => $order->id,
        'amount' => 5000.00,
        'payment_mode' => 'cash',
        'collected_by' => $this->admin->id,
    ]);
});

it('validates required fields when recording payment', function () {
    post(route('admin.payments.store'), [])
        ->assertSessionHasErrors(['order_id', 'shop_id', 'amount', 'payment_mode', 'payment_date']);
});

it('validates payment mode enum', function () {
    $shop = Shop::factory()->create(['created_by' => $this->admin->id]);
    $order = Order::factory()->create(['shop_id' => $shop->id]);

    post(route('admin.payments.store'), [
        'order_id' => $order->id,
        'shop_id' => $shop->id,
        'amount' => 100,
        'payment_mode' => 'invalid',
        'payment_date' => now()->format('Y-m-d'),
    ])->assertSessionHasErrors(['payment_mode']);
});

it('rejects payment when selected order does not belong to selected shop', function () {
    $shop = Shop::factory()->create(['created_by' => $this->admin->id]);
    $otherShop = Shop::factory()->create(['created_by' => $this->admin->id]);
    $order = Order::factory()->create(['shop_id' => $otherShop->id]);

    post(route('admin.payments.store'), [
        'order_id' => $order->id,
        'shop_id' => $shop->id,
        'amount' => 100,
        'payment_mode' => 'cash',
        'payment_date' => now()->format('Y-m-d'),
    ])->assertSessionHasErrors(['order_id']);
});

it('can view dealer ledger', function () {
    $shop = Shop::factory()->create(['created_by' => $this->admin->id]);

    get(route('admin.payments.ledger', $shop->id))
        ->assertOk();
});

it('redirects guests to login', function () {
    auth()->logout();

    get(route('admin.payments.index'))
        ->assertRedirect();
});
