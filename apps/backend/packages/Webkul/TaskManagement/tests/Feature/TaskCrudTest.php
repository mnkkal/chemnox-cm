<?php

use Webkul\TaskManagement\Models\Task;
use Webkul\User\Models\Admin;

use function Pest\Laravel\delete;
use function Pest\Laravel\get;
use function Pest\Laravel\post;

beforeEach(function () {
    $this->admin = Admin::factory()->create();
    $this->actingAs($this->admin, 'admin');
});

it('can list tasks', function () {
    Task::factory()->count(3)->create(['assigned_by' => $this->admin->id]);

    get(route('admin.task-management.index'))
        ->assertOk();
});

it('can show create form', function () {
    get(route('admin.task-management.create'))
        ->assertOk();
});

it('can create a task', function () {
    $assignedTo = Admin::factory()->create();

    post(route('admin.task-management.store'), [
        'title' => 'Test Task',
        'assigned_to' => $assignedTo->id,
        'category' => 'shop_visit',
        'priority' => 'high',
        'status' => 'pending',
        'deadline' => now()->addDays(7)->format('Y-m-d'),
    ])->assertRedirect(route('admin.task-management.index'));

    $this->assertDatabaseHas('tasks', [
        'title' => 'Test Task',
        'assigned_by' => $this->admin->id,
        'assigned_to' => $assignedTo->id,
    ]);
});

it('validates required title when creating', function () {
    post(route('admin.task-management.store'), [
        'assigned_to' => 1,
    ])->assertSessionHasErrors(['title']);
});

it('validates category enum', function () {
    post(route('admin.task-management.store'), [
        'title' => 'Test',
        'category' => 'invalid',
    ])->assertSessionHasErrors(['category']);
});

it('can edit a task', function () {
    $task = Task::factory()->create(['assigned_by' => $this->admin->id]);

    get(route('admin.task-management.edit', $task->id))
        ->assertOk();
});

it('can update a task', function () {
    $task = Task::factory()->create(['assigned_by' => $this->admin->id]);

    post(route('admin.task-management.update', $task->id), [
        'title' => 'Updated Title',
        'assigned_to' => $this->admin->id,
        'category' => 'demo_activity',
        'priority' => 'medium',
        'status' => 'pending',
    ])->assertRedirect(route('admin.task-management.index'));

    $this->assertDatabaseHas('tasks', [
        'id' => $task->id,
        'title' => 'Updated Title',
    ]);
});

it('can delete a task', function () {
    $task = Task::factory()->create(['assigned_by' => $this->admin->id]);

    delete(route('admin.task-management.delete', $task->id))
        ->assertRedirect(route('admin.task-management.index'));

    $this->assertDatabaseMissing('tasks', ['id' => $task->id]);
});

it('redirects guests to login', function () {
    auth()->logout();

    get(route('admin.task-management.index'))
        ->assertRedirect();
});
