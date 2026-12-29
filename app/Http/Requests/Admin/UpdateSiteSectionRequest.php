<?php

namespace App\Http\Requests\Admin;

use App\Support\SiteContent;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSiteSectionRequest extends FormRequest
{
    /**
     * Only signed-in admins reach this route (see the "auth" middleware).
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Rules are generated from the section's fields in config/sections.php.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'content' => ['required', 'array'],
            ...app(SiteContent::class)->rules($this->sectionKey()),
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            '*.regex' => 'The :attribute is not in a supported format.',
            'content.*.*.*.distinct' => 'Each :attribute must be unique.',
        ];
    }

    /**
     * Use the field labels from the admin form in error messages.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return app(SiteContent::class)->attributes($this->sectionKey());
    }

    public function sectionKey(): string
    {
        return (string) $this->route('key');
    }
}
