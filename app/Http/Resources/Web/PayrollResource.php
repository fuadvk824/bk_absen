<?php

namespace App\Http\Resources\Web;

use App\Enums\PayrollItemName;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;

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

            'employee' => $this->whenLoaded('employee', function () {
                return [
                    'id' => $this->employee?->id,
                    'employee_code' => $this->employee?->employee_code,
                    'name' => $this->employee?->name,
                    'office' => $this->employee?->office?->name,

                ];
            }),

            'items' => $this->whenLoaded('items', function () {
                return $this->items->map(function ($item) {
                    $enumName = PayrollItemName::tryFrom($item->name);

                    return [
                        'id' => $item->id,
                        'name' => $enumName?->label() ?? $item->name,
                        'keterangan' => $item->keterangan,
                        'type' => $item->type,
                        'amount' => (float) $item->amount,
                    ];
                })->values()->all();
            }),
        ];
    }
}
