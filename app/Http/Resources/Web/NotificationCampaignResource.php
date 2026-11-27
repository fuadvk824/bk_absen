<?php

namespace App\Http\Resources\Web;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class NotificationCampaignResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'message' => $this->message,

            'category' => $this->category?->value,
            'category_label' => $this->category?->label(),

            'priority' => $this->priority?->value,
            'priority_label' => $this->priority?->label(),

            'target_type' => $this->target_type?->value,
            'target_type_label' => $this->target_type?->label(),
            'target_data' => $this->target_data,

            'status' => $this->status?->value,
            'status_label' => $this->status?->label(),

            'sent_at' => $this->sent_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),

            'creator' => $this->whenLoaded('creator', fn() => [
                'id' => $this->creator?->id,
                'employee_code' => $this->creator?->employee_code,
                'name' => $this->creator?->name,
            ]),

            'recipients_count' => $this->recipients_count ?? 0,
            'read_count' => $this->read_recipients_count ?? 0,
            'unread_count' => $this->unread_recipients_count ?? 0,
        ];
    }
}
