<?php

namespace App\Http\Requests\Admin;

use App\Support\Appearance;
use App\Support\ColorContrast;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateAppearanceRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Accept colours typed with capitals or without the leading #.
     */
    protected function prepareForValidation(): void
    {
        $colors = $this->input('colors');

        if (! is_array($colors)) {
            return;
        }

        $this->merge(['colors' => array_map(function (mixed $color): mixed {
            if (! is_string($color)) {
                return $color;
            }

            $color = mb_strtolower(trim($color));

            return preg_match('/^[0-9a-f]{6}$/', $color) === 1 ? "#{$color}" : $color;
        }, $colors)]);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $fonts = config('appearance.fonts');
        $fontsFor = fn (string $role): array => array_keys(array_filter($fonts, fn (array $font): bool => in_array($role, $font['roles'], true)));
        $headingFont = $fonts[$this->input('typography.heading_font')] ?? null;
        $bodyFont = (string) $this->input('typography.body_font');

        $rules = [
            'preset' => ['nullable', 'string', Rule::in([...array_keys(config('appearance.presets')), Appearance::CUSTOM_PRESET])],
            'typography' => ['required', 'array'],
            'typography.heading_font' => ['required', 'string', Rule::in($fontsFor('heading'))],
            'typography.heading_weight' => ['required', 'integer', Rule::in($headingFont['weights'] ?? [])],
            'typography.heading_case' => ['required', 'string', Rule::in(array_keys(config('appearance.heading_cases')))],
            'typography.body_font' => ['required', 'string', Rule::in($fontsFor('body'))],
            'typography.body_weight' => ['required', 'integer', Rule::in(app(Appearance::class)->bodyWeights($bodyFont))],
            'typography.nav_font' => ['required', 'string', Rule::in($fontsFor('nav'))],
            'typography.text_scale' => ['required', Rule::in(array_map('strval', array_keys(config('appearance.text_scales'))))],
            'typography.heading_scale' => ['required', Rule::in(array_map('strval', array_keys(config('appearance.heading_scales'))))],
            'colors' => ['required', 'array'],
        ];

        foreach (array_keys(config('appearance.colors')) as $key) {
            $rules["colors.{$key}"] = ['required', 'string', 'regex:/^#[0-9a-f]{6}$/'];
        }

        return $rules;
    }

    /**
     * Refuse palettes that would make text hard to read.
     *
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $colors = array_filter((array) $this->input('colors'), fn (mixed $color): bool => ColorContrast::isHex($color));

                foreach (app(Appearance::class)->contrastProblems($colors) as $key => $message) {
                    if (! $validator->errors()->has("colors.{$key}")) {
                        $validator->errors()->add("colors.{$key}", $message);
                    }
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'colors.*.regex' => 'Use a 6-digit hex colour, like #ffc20e.',
            'colors.*.required' => 'Choose a colour.',
            'typography.heading_weight.in' => 'That weight is not available for the heading font.',
            'typography.body_weight.in' => 'That weight is not available for the body font.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'typography.heading_font' => 'heading font',
            'typography.body_font' => 'body font',
            'typography.nav_font' => 'navigation font',
            'typography.text_scale' => 'text size',
            'typography.heading_scale' => 'heading size',
        ];
    }
}
