<?php

use Illuminate\Http\UploadedFile;
use Webkul\ProductTraceability\Models\ProductBatch;
use Webkul\User\Models\Admin;

use function Pest\Laravel\get;
use function Pest\Laravel\post;

beforeEach(function () {
    $this->admin = Admin::factory()->create();
    $this->actingAs($this->admin, 'admin');
});

it('shows import form', function () {
    get(route('admin.product-batches.import'))
        ->assertOk();
});

it('rejects non-csv files', function () {
    $file = UploadedFile::fake()->create('test.pdf', 100);

    post(route('admin.product-batches.import.store'), [
        'csv_file' => $file,
    ])->assertSessionHasErrors(['csv_file']);
});

it('imports rows from valid csv', function () {
    $csvContent = "product_sku,gtin,batch_no,serial_no,manufacturer_date,expiry_date\n".
        ",CNX-001,BATCH-001,SER-001,2026-01-01,2028-01-01\n".
        ',CNX-002,BATCH-002,SER-002,2026-02-01,2028-02-01';

    $file = UploadedFile::fake()->createWithContent('batches.csv', $csvContent);

    post(route('admin.product-batches.import.store'), [
        'csv_file' => $file,
    ])->assertRedirect(route('admin.product-batches.index'));

    $this->assertDatabaseHas('product_batches', [
        'gtin' => 'CNX-001',
        'batch_no' => 'BATCH-001',
    ]);

    $this->assertDatabaseHas('product_batches', [
        'gtin' => 'CNX-002',
        'batch_no' => 'BATCH-002',
    ]);
});

it('skips duplicate rows during import', function () {
    ProductBatch::factory()->create([
        'gtin' => 'CNX-001',
        'batch_no' => 'BATCH-001',
        'serial_no' => 'SER-001',
    ]);

    $csvContent = "product_sku,gtin,batch_no,serial_no,manufacturer_date,expiry_date\n".
        ",CNX-001,BATCH-001,SER-001,2026-01-01,2028-01-01\n".
        ',CNX-003,BATCH-003,SER-003,2026-03-01,2028-03-01';

    $file = UploadedFile::fake()->createWithContent('batches.csv', $csvContent);

    post(route('admin.product-batches.import.store'), [
        'csv_file' => $file,
    ])->assertRedirect(route('admin.product-batches.index'));

    $this->assertDatabaseHas('product_batches', ['gtin' => 'CNX-003']);
});

it('rejects csv with missing required columns', function () {
    $csvContent = "name,value\nfoo,bar";

    $file = UploadedFile::fake()->createWithContent('bad.csv', $csvContent);

    post(route('admin.product-batches.import.store'), [
        'csv_file' => $file,
    ])->assertSessionHas('error');
});
