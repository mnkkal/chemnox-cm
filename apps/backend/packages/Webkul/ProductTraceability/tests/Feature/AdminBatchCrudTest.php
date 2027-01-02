<?php

use Webkul\ProductTraceability\Models\ProductBatch;
use Webkul\User\Models\Admin;

use function Pest\Laravel\delete;
use function Pest\Laravel\get;
use function Pest\Laravel\post;

beforeEach(function () {
    $this->admin = Admin::factory()->create();
    $this->actingAs($this->admin, 'admin');
});

it('can list batches', function () {
    ProductBatch::factory()->count(3)->create();

    get(route('admin.product-batches.index'))
        ->assertOk()
        ->assertSeeText(trans('product_traceability::app.batch-management'));
});

it('can show create form', function () {
    get(route('admin.product-batches.create'))
        ->assertOk()
        ->assertSeeText(trans('product_traceability::app.create-batch'));
});

it('can create a batch', function () {
    post(route('admin.product-batches.store'), [
        'gtin' => 'CNX-001',
        'batch_no' => 'BATCH-001',
        'serial_no' => 'SER-001',
        'manufacturer_date' => now()->format('Y-m-d'),
        'expiry_date' => now()->addYears(2)->format('Y-m-d'),
    ])->assertRedirect(route('admin.product-batches.index'));

    $this->assertDatabaseHas('product_batches', [
        'gtin' => 'CNX-001',
        'batch_no' => 'BATCH-001',
        'serial_no' => 'SER-001',
    ]);
});

it('keeps manufacturing and expiry dates blank when not provided', function () {
    post(route('admin.product-batches.store'), [
        'gtin' => 'CNX-NODATE',
        'batch_no' => 'BATCH-NODATE',
    ])->assertRedirect(route('admin.product-batches.index'));

    $this->assertDatabaseHas('product_batches', [
        'gtin' => 'CNX-NODATE',
        'batch_no' => 'BATCH-NODATE',
        'manufacturer_date' => null,
        'expiry_date' => null,
    ]);
});

it('validates required gtin and batch_no', function () {
    post(route('admin.product-batches.store'), [])
        ->assertSessionHasErrors(['gtin', 'batch_no']);
});

it('validates gtin max length', function () {
    post(route('admin.product-batches.store'), [
        'gtin' => str_repeat('A', 51),
        'batch_no' => 'BATCH-001',
    ])->assertSessionHasErrors(['gtin']);
});

it('validates expiry_date must be after manufacturer_date', function () {
    post(route('admin.product-batches.store'), [
        'gtin' => 'CNX-001',
        'batch_no' => 'BATCH-001',
        'manufacturer_date' => now()->addYears(2)->format('Y-m-d'),
        'expiry_date' => now()->format('Y-m-d'),
    ])->assertSessionHasErrors(['expiry_date']);
});

it('enforces unique gtin+batch_no+serial_no', function () {
    ProductBatch::factory()->create([
        'gtin' => 'CNX-001',
        'batch_no' => 'BATCH-001',
        'serial_no' => 'SER-001',
    ]);

    post(route('admin.product-batches.store'), [
        'gtin' => 'CNX-001',
        'batch_no' => 'BATCH-001',
        'serial_no' => 'SER-001',
    ])->assertSessionHasErrors(['gtin']);
});

it('can edit a batch', function () {
    $batch = ProductBatch::factory()->create();

    get(route('admin.product-batches.edit', $batch->id))
        ->assertOk()
        ->assertSeeText(trans('product_traceability::app.edit-batch'));
});

it('can update a batch', function () {
    $batch = ProductBatch::factory()->create();

    post(route('admin.product-batches.update', $batch->id), [
        'gtin' => $batch->gtin,
        'batch_no' => $batch->batch_no,
        'expiry_date' => now()->addYears(3)->format('Y-m-d'),
    ])->assertRedirect(route('admin.product-batches.index'));
});

it('can delete a batch', function () {
    $batch = ProductBatch::factory()->create();

    delete(route('admin.product-batches.delete', $batch->id))
        ->assertRedirect(route('admin.product-batches.index'));

    $this->assertDatabaseMissing('product_batches', ['id' => $batch->id]);
});

it('can download QR code', function () {
    $batch = ProductBatch::factory()->create();

    get(route('admin.product-batches.qr', $batch->id))
        ->assertOk()
        ->assertHeader('Content-Type', 'image/svg+xml');
});

it('can view QR code page', function () {
    $batch = ProductBatch::factory()->create();

    get(route('admin.product-batches.qr.view', $batch->id))
        ->assertOk()
        ->assertSee($batch->gtin)
        ->assertSee('data:image/svg+xml;base64,', false);
});

it('redirects guests to login', function () {
    auth()->logout();

    get(route('admin.product-batches.index'))
        ->assertRedirect();
});
