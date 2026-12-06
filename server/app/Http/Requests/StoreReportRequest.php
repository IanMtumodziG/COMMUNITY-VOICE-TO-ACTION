<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'category_id' => ['required', 'exists:categories,id'],
            'community_id' => ['required', 'exists:communities,id'],
            'description' => ['required', 'string', 'min:10', 'max:5000'],
            'landmark' => ['required', 'string', 'min:5', 'max:500'],
            'contact_info' => ['nullable', 'string', 'max:500'],
            'idempotency_key' => ['nullable', 'string', 'max:64'],
        ];
    }

    public function messages(): array
    {
        return [
            'category_id.required' => 'Please select an issue category.',
            'category_id.exists' => 'The selected category is invalid.',
            'community_id.required' => 'Please select the affected community or area.',
            'community_id.exists' => 'The selected community is invalid.',
            'description.required' => 'Please describe the issue in detail.',
            'description.min' => 'The description must be at least 10 characters.',
            'landmark.required' => 'Please describe a nearby landmark so the issue can be located.',
            'landmark.min' => 'The landmark description must be at least 5 characters.',
        ];
    }
}
