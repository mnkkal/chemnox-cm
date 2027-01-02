<?php

return [
    [
        'key' => 'attendance',
        'name' => 'Attendance & Location',
        'route' => 'admin.attendance.index',
        'sort' => 4,
        'icon' => 'icon-location',
        'view_live' => [
            'key' => 'attendance.view_live',
            'name' => 'View Live Locations',
            'route' => 'admin.attendance.index',
            'sort' => 1,
            'icon' => 'icon-location',
        ],
        'manage_own' => [
            'key' => 'attendance.manage_own',
            'name' => 'Manage Own Attendance',
            'route' => 'admin.attendance.dashboard',
            'sort' => 11,
            'icon' => 'icon-user',
        ],

    ],
];
