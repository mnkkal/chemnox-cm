<?php

use Laravel\Sanctum\Sanctum;
use Webkul\User\Models\Admin;
use Webkul\User\Models\Role;

function staffWithPermissions(array $permissions): Admin
{
    $role = Role::factory()->create([
        'permission_type' => 'custom',
        'permissions' => $permissions,
    ]);

    return Admin::factory()->create(['role_id' => $role->id]);
}

it('allows overdue invoices with the dollar connect permission', function () {
    Sanctum::actingAs(staffWithPermissions(['dollar_connect']));

    $this->getJson('/api/v1/dollar-connect/overdue')
        ->assertOk()
        ->assertJsonStructure(['count', 'total_overdue', 'invoices']);
});

it('denies overdue invoices without the dollar connect permission', function () {
    Sanctum::actingAs(staffWithPermissions(['dashboard']));

    $this->getJson('/api/v1/dollar-connect/overdue')->assertForbidden();
});

it('allows the dashboard with the dollar connect permission', function () {
    $this->actingAs(staffWithPermissions(['dollar_connect']), 'admin')
        ->get(route('admin.dollar-connect.index'))
        ->assertOk();
});

it('denies the dashboard and sync without permission', function () {
    $this->actingAs(staffWithPermissions(['dashboard']), 'admin');

    $this->get(route('admin.dollar-connect.index'))->assertUnauthorized();

    $this->post(route('admin.dollar-connect.sync'))->assertUnauthorized();
});

it('denies sync to a view only role', function () {
    $this->actingAs(staffWithPermissions(['dollar_connect']), 'admin')
        ->post(route('admin.dollar-connect.sync'))
        ->assertUnauthorized();
});
