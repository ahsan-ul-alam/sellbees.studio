<?php

namespace App\Http\Requests\Admin;

use App\Support\SiteContent;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSectionLayoutRequest extends FormRequest
{
    /**
     * Only signed-in admins reach this route (see the "auth" middleware).
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $keys = array_column(app(SiteContent::class)->sections(), 'key');

        return [
            'order' => ['required', 'array'],
            'order.*' => ['required', 'string', 'distinct', Rule::in($keys)],
            'enabled' => ['present', 'array'],
            'enabled.*' => ['string', Rule::in($keys)],
        ];
    }
}
