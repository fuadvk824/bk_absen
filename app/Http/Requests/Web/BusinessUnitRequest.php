<?php

namespace App\Http\Requests\Web;

use Illuminate\Foundation\Http\FormRequest;

use Illuminate\Validation\Rule;

class BusinessUnitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $businessUnitId = $this->route('business_unit')?->id;

        return [
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('business_units', 'name')->ignore($businessUnitId),
            ],

            'description' => [
                'nullable',
                'string',
            ],

            'status' => [
                'required',
                Rule::in(['active', 'inactive']),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama unit bisnis wajib diisi.',
            'name.unique' => 'Nama unit bisnis sudah digunakan.',
            'status.required' => 'Status wajib dipilih.',
            'status.in' => 'Status tidak valid.',
        ];
    }
}
