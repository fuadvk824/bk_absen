<?php

namespace App\Http\Resources\Web;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PayrollItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            'name' => $this->name,

            'keterangan' => $this->keterangan,

            'type' => $this->type,

            'amount' => (float) $this->amount,

            'source_type' => $this->source_type,

            'source_id' => $this->source_id,

            'source' => $this->whenLoaded('source', function () {
                return $this->source
                    ? [
                        'id' => $this->source->id,
                    ]
                    : null;
            }),
        ];
    }
}
