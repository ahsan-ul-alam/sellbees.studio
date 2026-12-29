<?php

namespace App\Http\Requests;

use App\Support\SiteContent;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreProjectInquiryRequest extends FormRequest
{
    /**
     * Anyone visiting the website may submit a project inquiry.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $options = app(SiteContent::class)->inquiryOptions();

        return [
            'full_name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40', 'regex:/^[0-9+()\-.\s]{6,40}$/'],
            'company' => ['nullable', 'string', 'max:160'],
            'service' => ['required', 'string', Rule::in(array_keys($options['services']))],
            'budget' => ['required', 'string', Rule::in(array_keys($options['budgets']))],
            'timeline' => ['required', 'string', Rule::in(array_keys($options['timelines']))],
            'description' => ['required', 'string', 'min:20', 'max:5000'],
            'reference_url' => ['nullable', 'string', 'url:http,https', 'max:2048'],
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
            'phone.regex' => 'Please enter a valid phone number.',
            'service.in' => 'Please choose one of the listed services.',
            'budget.in' => 'Please choose one of the listed budget ranges.',
            'timeline.in' => 'Please choose one of the listed timelines.',
            'description.min' => 'Tell us a little more about the project (at least 20 characters).',
            'reference_url.url' => 'Please enter a full link starting with http:// or https://.',
        ];
    }

    /**
     * Get custom attribute names for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'full_name' => 'full name',
            'email' => 'email address',
            'reference_url' => 'reference URL',
        ];
    }
}
