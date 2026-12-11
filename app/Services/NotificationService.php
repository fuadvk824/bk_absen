<?php

namespace App\Services;

use App\Enums\NotificationCategory;
use App\Enums\NotificationPriority;
use App\Enums\NotificationStatus;
use App\Enums\NotificationTargetType;
use App\Models\Employee;
use App\Models\Notification;
use App\Models\NotificationCampaign;
use Illuminate\Support\Facades\DB;

class NotificationService
{
    public static function sendToEmployee(
        Employee $employee,
        string $title,
        string $message,
        NotificationCategory $category = NotificationCategory::ANNOUNCEMENT,
        NotificationPriority $priority = NotificationPriority::NORMAL,
        ?int $createdBy = null
    ): NotificationCampaign {

        return DB::transaction(function () use (
            $employee,
            $title,
            $message,
            $category,
            $priority,
            $createdBy
        ) {
            $campaign = NotificationCampaign::create([
                'title' => $title,
                'message' => $message,
                'category' => $category,
                'priority' => $priority,
                'target_type' => NotificationTargetType::EMPLOYEE,
                'target_data' => [
                    'employee_ids' => [$employee->id],
                ],
                'created_by' => $createdBy,
                'status' => NotificationStatus::SENT,
                'sent_at' => now(),
            ]);

            Notification::create([
                'campaign_id' => $campaign->id,
                'employee_id' => $employee->id,
            ]);

            return $campaign;
        });
    }
}
