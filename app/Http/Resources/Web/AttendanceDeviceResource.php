<?php

namespace App\Http\Resources\Web;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AttendanceDeviceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $device = $this->device ?? '-';

        $parts = explode('-', $device, 2);

        $platform = $parts[0] ?? '-';
        $version = $parts[1] ?? '-';

        return [
            'id' => $this->id,

            'employee_name' => $this->employee?->name ?? '-',
            'office_name' => $this->employee?->office?->name ?? '-',

            'device' => $device,
            'platform' => strtoupper($platform),
            'version' => $version,

            'tanggal' => $this->tanggal->format('Y-m-d'),
        ];
    }
}
