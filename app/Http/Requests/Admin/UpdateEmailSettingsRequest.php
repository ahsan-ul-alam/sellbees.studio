<?php

namespace App\Http\Requests\Admin;

use App\Support\MailSettings;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateEmailSettingsRequest extends FormRequest
{
    public const int MAX_RECIPIENTS = 5;

    public const int MAX_CONFIRMATION_LENGTH = 1000;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Turn the comma- or line-separated recipient list into an array.
     */
    protected function prepareForValidation(): void
    {
        $recipients = $this->input('recipients');

        if ($recipients === null) {
            $this->merge(['recipients' => []]);
        }

        if (is_string($recipients)) {
            $this->merge([
                'recipients' => array_values(array_filter(array_map('trim', preg_split('/[\s,;]+/', $recipients) ?: []))),
            ]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'notify' => ['boolean'],
            'recipients' => ['array', 'max:'.self::MAX_RECIPIENTS, Rule::requiredIf($this->boolean('notify'))],
            'recipients.*' => ['email:rfc', 'max:255'],
            'host' => ['required', 'string', 'max:255', 'regex:/^[a-z0-9.-]+$/i'],
            'port' => ['required', 'integer', 'between:1,65535'],
            'encryption' => ['required', Rule::in(MailSettings::ENCRYPTIONS)],
            'username' => ['nullable', 'string', 'max:255'],
            'password' => ['nullable', 'string', 'max:255'],
            'from_address' => ['required', 'email:rfc', 'max:255'],
            'from_name' => ['nullable', 'string', 'max:100'],
            'confirm_visitors' => ['boolean'],
            'confirmation_message' => ['nullable', 'string', 'max:'.self::MAX_CONFIRMATION_LENGTH],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'recipients.required' => 'Add at least one address to send new inquiries to.',
            'recipients.max' => 'Send to at most '.self::MAX_RECIPIENTS.' addresses.',
            'recipients.*.email' => '":input" is not a valid email address.',
            'host.regex' => 'Enter just the server name, e.g. smtp.gmail.com.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'host' => 'SMTP server',
            'from_address' => 'sender email',
            'from_name' => 'sender name',
            'confirmation_message' => 'confirmation message',
        ];
    }
}
