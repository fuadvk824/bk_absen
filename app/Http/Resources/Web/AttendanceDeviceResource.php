<?php

namespace App\Http\Resources\Web;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AttendanceDeviceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'employee_name' => $this->employee?->name ?? '-',
            'office_name' => $this->employee?->office?->name ?? '-',
            'device' => $this->device ?? '-',
        ];
    }
}
