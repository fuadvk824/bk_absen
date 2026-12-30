<?php

namespace App\Http\Resources\Web;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MonitoringNotReadyResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'employee_id' => $this->employee_id,

            'employee_code' => $this->employee_code,
            'name' => $this->name,

            'office_name' => $this->office_name,

            'start_date' => $this->start_date,
            'end_date' => $this->end_date,

            'is_ready' => (bool) $this->is_ready,
        ];
    }
}
