<?php

namespace Webkul\Notification\Repositories;

use Illuminate\Support\Facades\DB;
use Webkul\Core\Eloquent\Repository;

class NotificationRepository extends Repository
{
    public function model(): string
    {
        return 'Webkul\Notification\Contracts\Notification';
    }

    public function getParamsData(array $params): array
    {
        $query = $this->model->with('order');

        if (isset($params['status']) && $params['status'] != 'All') {
            $query->whereHas('order', function ($q) use ($params) {
                $q->where(['status' => $params['status']]);
            });
        }

        if (isset($params['read']) && isset($params['limit'])) {
            $query->where('read', $params['read'])->limit($params['limit']);
        } elseif (isset($params['limit'])) {
            $query->limit($params['limit']);
        }

        $notifications = $query->latest()->paginate($params['limit'] ?? 10);

        $statusCounts = $this->model->join('orders', 'notifications.order_id', '=', 'orders.id')
            ->select('orders.status', DB::raw('COUNT(*) as status_count'))
            ->groupBy('orders.status')
            ->get();

        return ['notifications' => $notifications, 'status_counts' => $statusCounts];
    }

    public function getAll(array $params = [])
    {
        $query = $this->model->with('order');

        $notifications = $query->latest()->paginate($params['limit'] ?? 10);

        $statusCounts = $this->model->join('orders', 'notifications.order_id', '=', 'orders.id')
            ->select('orders.status', DB::raw('COUNT(*) as status_count'))
            ->groupBy('orders.status')
            ->get();

        return ['notifications' => $notifications, 'status_counts' => $statusCounts];
    }

    public function getForUser(int $userId, int $limit = 20)
    {
        return $this->model->with(['order', 'sender'])
            ->where(function ($q) use ($userId) {
                $q->where('notifiable_id', $userId)
                    ->where('notifiable_type', 'admin')
                    ->orWhereNull('notifiable_id');
            })
            ->latest()
            ->limit($limit)
            ->get();
    }

    public function markAsRead($id)
    {
        return $this->model->where('id', $id)->update(['read' => 1]);
    }

    public function markAllAsRead(int $userId)
    {
        return $this->model
            ->where('notifiable_id', $userId)
            ->where('notifiable_type', 'admin')
            ->update(['read' => 1]);
    }

    public function getUnreadCount(int $userId): int
    {
        return $this->model
            ->where(function ($q) use ($userId) {
                $q->where('notifiable_id', $userId)
                    ->where('notifiable_type', 'admin')
                    ->orWhereNull('notifiable_id');
            })
            ->where('read', 0)
            ->count();
    }
}
