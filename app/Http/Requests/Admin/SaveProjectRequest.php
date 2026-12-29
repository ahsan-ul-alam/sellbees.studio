<?php

namespace App\Http\Requests\Admin;

use App\Models\Project;
use App\Support\SiteContent;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validates a project from the admin form, sent under "content" with the
 * fields from config/projects.php.
 */
class SaveProjectRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Lower-case the page address so links stay predictable.
     */
    protected function prepareForValidation(): void
    {
        $content = $this->input('content');

        if (is_array($content) && is_string($content['slug'] ?? null)) {
            $content['slug'] = mb_strtolower(trim($content['slug']));
            $this->merge(['content' => $content]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $rules = app(SiteContent::class)->fieldRules(config('projects.fields'), 'content');
        $project = $this->route('project');

        $rules['content'] = ['required', 'array'];
        $rules['content.slug'][] = Rule::unique('projects', 'slug')->ignore($project instanceof Project ? $project->id : null);

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'content.slug.unique' => 'Another project already uses this page address.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return app(SiteContent::class)->fieldAttributes(config('projects.fields'), 'content');
    }

    /**
     * The validated project, cleaned up and ready to save.
     *
     * @return array<string, mixed>
     */
    public function projectData(): array
    {
        $data = app(SiteContent::class)->sanitize(config('projects.fields'), $this->validated('content'));

        return array_map(fn (mixed $value): mixed => $value === '' ? null : $value, $data);
    }
}
