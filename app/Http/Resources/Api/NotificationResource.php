<?php

namespace App\Http\Resources\Api;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class NotificationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'campaign_id' => $this->campaign_id,
            'employee_id' => $this->employee_id,

            'read_at' => $this->read_at?->toISOString(),
            'is_read' => $this->read_at !== null,

            'created_at' => $this->created_at?->toISOString(),

            'employee' => $this->whenLoaded('employee', fn() => [
                'id' => $this->employee?->id,
                'employee_code' => $this->employee?->employee_code,
                'name' => $this->employee?->name,
                'status' => $this->employee?->status,
                'office' => $this->employee?->office?->name,
            ]),

            'campaign' => $this->whenLoaded('campaign', fn() => [
                'id' => $this->campaign?->id,
                'title' => $this->campaign?->title,
                'message' => $this->campaign?->message,
                'category' => $this->campaign?->category,
                'priority' => $this->campaign?->priority,
                'sent_at' => $this->campaign?->sent_at?->toISOString(),
            ]),
        ];
    }
}
