<?php

namespace Webkul\Notification\Services;

use Webkul\Notification\Events\CreateGeneralNotification;
use Webkul\Notification\Repositories\NotificationRepository;

class NotificationHelper
{
    protected $notificationRepository;

    public function __construct(NotificationRepository $notificationRepository)
    {
        $this->notificationRepository = $notificationRepository;
    }

    public function send(array $data)
    {
        $record = $this->notificationRepository->create([
            'type' => $data['type'] ?? 'general',
            'title' => $data['title'] ?? '',
            'message' => $data['message'] ?? '',
            'link' => $data['link'] ?? null,
            'order_id' => $data['order_id'] ?? null,
            'notifiable_id' => $data['notifiable_id'] ?? null,
            'notifiable_type' => $data['notifiable_type'] ?? 'admin',
            'sender_id' => $data['sender_id'] ?? null,
            'additional_data' => $data['additional_data'] ?? null,
            'read' => 0,
        ]);

        event(new CreateGeneralNotification([
            'id' => $record->id,
            'type' => $data['type'] ?? 'general',
            'title' => $data['title'] ?? '',
            'message' => $data['message'] ?? '',
            'link' => $data['link'] ?? null,
            'notifiable_id' => $data['notifiable_id'] ?? null,
            'created_at' => $record->created_at,
        ]));

        return $record;
    }

    public function sendToUser(int $userId, string $title, string $message, array $options = [])
    {
        return $this->send(array_merge([
            'notifiable_id' => $userId,
            'notifiable_type' => 'admin',
            'title' => $title,
            'message' => $message,
        ], $options));
    }

    public function sendTaskAssigned(int $userId, int $taskId, string $taskTitle)
    {
        return $this->sendToUser(
            $userId,
            'New Task Assigned',
            "You have been assigned a new task: {$taskTitle}",
            [
                'type' => 'task_assigned',
                'link' => "/admin/task-management/edit/{$taskId}",
                'additional_data' => ['task_id' => $taskId],
            ]
        );
    }

    public function sendExpenseApproved(int $userId, int $expenseId, string $status)
    {
        $title = $status === 'approved' ? 'Expense Approved' : 'Expense Rejected';
        $message = "Your expense #{$expenseId} has been {$status}.";

        return $this->sendToUser(
            $userId,
            $title,
            $message,
            [
                'type' => 'expense_'.$status,
                'link' => "/admin/expense/edit/{$expenseId}",
                'additional_data' => ['expense_id' => $expenseId],
            ]
        );
    }

    public function sendOrderPendingApproval(int $managerId, int $orderId)
    {
        return $this->sendToUser(
            $managerId,
            'Order Pending Approval',
            "Order #{$orderId} is pending your approval.",
            [
                'type' => 'order_approval',
                'link' => "/admin/sales/orders/{$orderId}",
                'additional_data' => ['order_id' => $orderId],
            ]
        );
    }
}
