<?php

use Webkul\User\Models\Admin;

use function Pest\Laravel\post;

beforeEach(function () {
    $this->admin = Admin::factory()->create();
    $this->actingAs($this->admin, 'admin');
});

it('can start a day with location', function () {
    post(route('admin.attendance.start'), [
        'latitude' => 19.0760,
        'longitude' => 72.8777,
    ])->assertSessionHasNoErrors();

    $this->assertDatabaseHas('attendance_records', [
        'user_id' => $this->admin->id,
        'status' => 'active',
    ]);
});

it('prevents duplicate day start', function () {
    post(route('admin.attendance.start'), [
        'latitude' => 19.0760,
        'longitude' => 72.8777,
    ]);

    post(route('admin.attendance.start'), [
        'latitude' => 19.0760,
        'longitude' => 72.8777,
    ])->assertStatus(400);
});

it('validates location when starting day', function () {
    post(route('admin.attendance.start'), [])
        ->assertSessionHasErrors(['latitude', 'longitude']);
});

it('can end a started day', function () {
    post(route('admin.attendance.start'), [
        'latitude' => 19.0760,
        'longitude' => 72.8777,
    ]);

    post(route('admin.attendance.end'), [
        'latitude' => 19.0760,
        'longitude' => 72.8777,
    ])->assertSessionHasNoErrors();
});
