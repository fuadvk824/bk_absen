<?php

namespace App\Http\Resources\Web;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReimbursementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'employee_id' => $this->employee_id,
            'employee' => $this->whenLoaded('employee', function () {
                return [
                    'id' => $this->employee->id,
                    'employee_code' => $this->employee->employee_code,
                    'name' => $this->employee->name,
                    'office' => $this->employee->office?->name,
                ];
            }),

            'date' => $this->date?->format('Y-m-d'),
            'name' => $this->name,
            'description' => $this->description,
            'amount' => $this->amount,
            'file' => $this->file
                ? asset('storage/' . $this->file)
                : null,

            'status' => $this->status,
            'is_paid' => $this->is_paid,

            'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
        ];
    }
}