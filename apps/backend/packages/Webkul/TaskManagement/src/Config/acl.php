<?php

return [
    [
        'key' => 'task_management',
        'name' => 'Task Management',
        'route' => 'admin.task-management.index',
        'sort' => 5,
    ],
    [
        'key' => 'task_management.tasks',
        'name' => 'Tasks',
        'route' => 'admin.task-management.index',
        'sort' => 1,
    ],
    // [
    //     'key'   => 'task_management.tasks.view',
    //     'name'  => 'View',
    //     'route' => 'admin.task-management.view',
    //     'sort'  => 1,
    // ],
    [
        'key' => 'task_management.tasks.create',
        'name' => 'Create',
        'route' => 'admin.task-management.create',
        'sort' => 2,
    ],
    // [
    //     'key'   => 'task_management.tasks.edit',
    //     'name'  => 'Edit',
    //     'route' => 'admin.task-management.edit',
    //     'sort'  => 3,
    // ],
    // [
    //     'key'   => 'task_management.tasks.delete',
    //     'name'  => 'Delete',
    //     'route' => 'admin.task-management.delete',
    //     'sort'  => 4,
    // ],
];
