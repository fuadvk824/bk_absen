<?php

namespace App\Http\Resources\Web;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PayrollResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            'period_start' => $this->period_start?->format('Y-m-d'),

            'period_end' => $this->period_end?->format('Y-m-d'),

            'basic_salary' => (float) $this->basic_salary,

            'total_additions' => (float) $this->total_additions,

            'total_deductions' => (float) $this->total_deductions,

            'net_salary' => (float) $this->net_salary,

            'is_locked' => $this->is_locked,

            'employee' => [
                'id' => $this->employee?->id,

                'employee_code' => $this->employee?->employee_code,

                'name' => $this->employee?->name,

                'office' => $this->employee?->office?->name,

                'department' => $this->employee?->department?->name,

                'position' => $this->employee?->position?->name,
            ],

            'items' => PayrollItemResource::collection(
                $this->whenLoaded('items')
            ),
        ];
    }
}
