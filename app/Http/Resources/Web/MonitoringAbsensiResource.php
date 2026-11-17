<?php

namespace App\Http\Resources\Web;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MonitoringAbsensiResource extends JsonResource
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
            'employee_code' => $this->employee_code,
            'name' => $this->name,

            'office_name' => $this->office_name,
            'department_name' => $this->department_name,
            'position_name' => $this->position_name,

            'shift_id' => $this->shift_id,
            'name_shift' => $this->name_shift,

            'status' => $this->status,
        ];
    }
}
