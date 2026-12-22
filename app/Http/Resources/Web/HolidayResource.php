<?php

namespace App\Http\Resources\Web;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class HolidayResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'date' => $this->date?->format('Y-m-d'),
            'type' => $this->type,
            'is_global' => $this->is_global,
            'description' => $this->description,

            'offices' => $this->whenLoaded('offices', function () {
                return $this->offices->map(fn($office) => [
                    'id' => $office->id,
                    'name' => $office->name,
                ]);
            }),

            'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
        ];
    }
}
