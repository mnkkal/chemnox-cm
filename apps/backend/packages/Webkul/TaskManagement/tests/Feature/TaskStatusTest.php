<?php

use Webkul\TaskManagement\Models\Task;
use Webkul\User\Models\Admin;

use function Pest\Laravel\post;

beforeEach(function () {
    $this->admin = Admin::factory()->create();
    $this->actingAs($this->admin, 'admin');
});

it('can update task status to in_progress', function () {
    $task = Task::factory()->create([
        'assigned_by' => $this->admin->id,
        'status' => 'pending',
    ]);

    post(route('admin.task-management.status', $task->id), [
        'status' => 'in_progress',
    ]);

    $this->assertDatabaseHas('tasks', [
        'id' => $task->id,
        'status' => 'in_progress',
    ]);
});

it('sets started_at when status becomes in_progress', function () {
    $task = Task::factory()->create([
        'assigned_by' => $this->admin->id,
        'status' => 'pending',
    ]);

    post(route('admin.task-management.status', $task->id), [
        'status' => 'in_progress',
    ]);

    $task->refresh();
    expect($task->started_at)->not->toBeNull();
});

it('sets completed_at when status becomes completed', function () {
    $task = Task::factory()->create([
        'assigned_by' => $this->admin->id,
        'status' => 'in_progress',
    ]);

    post(route('admin.task-management.status', $task->id), [
        'status' => 'completed',
    ]);

    $task->refresh();
    expect($task->completed_at)->not->toBeNull();
});

it('validates status enum', function () {
    $task = Task::factory()->create([
        'assigned_by' => $this->admin->id,
        'status' => 'pending',
    ]);

    post(route('admin.task-management.status', $task->id), [
        'status' => 'invalid_status',
    ])->assertSessionHasErrors(['status']);
});
