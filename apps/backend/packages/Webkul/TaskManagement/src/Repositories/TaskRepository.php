<?php

namespace Webkul\TaskManagement\Repositories;

use Webkul\Core\Eloquent\Repository;

class TaskRepository extends Repository
{
    public function model(): string
    {
        return 'Webkul\\TaskManagement\\Models\\Task';
    }
}
