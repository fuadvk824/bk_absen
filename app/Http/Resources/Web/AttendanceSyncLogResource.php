<?php

namespace App\Http\Resources\Web;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AttendanceSyncLogResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id'              => $this->id,
            'employee_id'     => $this->employee_id,
            'employee_name'   => $this->employee?->name ?? '-',
            'attendance_type' => $this->attendance_type,
            'attendance_at'   => $this->attendance_at?->toISOString(),

            'error_stage'     => $this->error_stage,
            'http_status'     => $this->http_status,
            'error_code'      => $this->error_code,
            'error_message'   => $this->error_message,

            'attempt_number'  => $this->attempt_number,
            'status'          => $this->status,

            'is_duplicate'    => (bool) $this->is_duplicate,

            'created_at'      => $this->created_at?->toISOString(),
        ];
        // return [
        //     'id'                => $this->id,
        //     'user_id'           => $this->user_id,
        //     'employee_id'       => $this->employee_id,
        //     'client_event_id'   => $this->client_event_id,
        //     'report_id'         => $this->report_id,
        //     'attendance_type'   => $this->attendance_type,
        //     'attendance_at'     => $this->attendance_at?->toISOString(),
        //     'error_stage'       => $this->error_stage,
        //     'http_status'       => $this->http_status,
        //     'error_code'        => $this->error_code,
        //     'error_message'     => $this->error_message,
        //     'attempt_number'    => $this->attempt_number,
        //     'app_version'       => $this->app_version,
        //     'device_info'       => $this->device_info,
        //     'metadata'          => $this->metadata,
        //     'status'            => $this->status,
        //     'resolved_at'       => $this->resolved_at?->toISOString(),
        //     'created_at'        => $this->created_at?->toISOString(),
        //     'updated_at'        => $this->updated_at?->toISOString(),
        // ];
    }
}
