<?php

namespace App\Http\Requests\Admin;

use App\Support\Cloudinary;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateCloudinarySettingsRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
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
        $hasSavedSecret = app(Cloudinary::class)->credentials()['api_secret'] !== '';

        return [
            'cloud_name' => ['required', 'string', 'max:100', 'regex:/^[a-z0-9_-]+$/i'],
            'api_key' => ['required', 'string', 'max:100', 'regex:/^[a-z0-9_-]+$/i'],
            'api_secret' => [$hasSavedSecret ? 'nullable' : 'required', 'string', 'max:200', 'regex:/^[a-z0-9_-]+$/i'],
            'folder' => ['nullable', 'string', 'max:100', 'regex:/^[a-z0-9_\-\/]+$/i'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'cloud_name.regex' => 'The cloud name only has letters, numbers, dashes and underscores — copy it from your Cloudinary dashboard.',
            'api_key.regex' => 'The API key only has letters and numbers — copy it from Settings → API Keys in Cloudinary.',
            'api_secret.regex' => 'The API secret only has letters, numbers, dashes and underscores — copy it from Settings → API Keys in Cloudinary.',
            'folder.regex' => 'Use letters, numbers, dashes, underscores and / for sub-folders.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'cloud_name' => 'cloud name',
            'api_key' => 'API key',
            'api_secret' => 'API secret',
        ];
    }
}
