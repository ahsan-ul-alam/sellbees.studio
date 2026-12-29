<?php

namespace App\Support;

use App\Models\Project;
use App\Models\SiteSection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * The website's editable content: the section definitions and defaults from
 * config/sections.php merged with what has been saved in the admin panel.
 *
 * Resolved once per request and cached until the next change.
 */
class SiteContent
{
    public const string CACHE_KEY = 'site-content';

    public const string SETTINGS_KEY = 'site';

    /**
     * Cloudinary delivery settings for 1200 × 630 social preview images.
     */
    public const string SHARE_IMAGE_TRANSFORM = 'f_jpg,q_auto,c_fill,w_1200,h_630';

    private const string IMAGE_PATTERN = '/^(https?:\/\/\S+|cloudinary:\S+|[a-z0-9][a-z0-9-]*|\/(?:[a-z0-9][a-z0-9._-]*\/)*[a-z0-9][a-z0-9._-]*\.(?:png|jpe?g|webp|svg|gif|avif))$/i';

    private const string YOUTUBE_PATTERN = '/^https?:\/\/(www\.|m\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be)\/\S+$/i';

    private const string LINK_PATTERN = '/^(#[\w-]*|\/\S*|https?:\/\/\S+|mailto:\S+|tel:[\d+\-\s().]+)$/i';

    /**
     * @var array<string, array<string, mixed>>|null
     */
    private ?array $resolved = null;

    /**
     * @return array<string, array<string, mixed>>
     */
    public function definitions(): array
    {
        return config('sections', []);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function definition(string $key): ?array
    {
        return $this->definitions()[$key] ?? null;
    }

    public function exists(string $key): bool
    {
        return $this->definition($key) !== null;
    }

    /**
     * One section (or the site settings) with its saved state merged in.
     *
     * @return array{key: string, label: string, description: string, anchor: ?string, locked: bool, enabled: bool, position: int, content: array<string, mixed>}|null
     */
    public function section(string $key): ?array
    {
        return $this->resolve()[$key] ?? null;
    }

    /**
     * Every page section in page order, excluding the site settings.
     *
     * @return list<array{key: string, label: string, description: string, anchor: ?string, locked: bool, enabled: bool, position: int, content: array<string, mixed>}>
     */
    public function sections(): array
    {
        return array_values(array_filter($this->resolve(), fn (array $section): bool => ! $section['locked']));
    }

    /**
     * The sections that are switched on, in page order.
     *
     * @return list<array{key: string, label: string, description: string, anchor: ?string, locked: bool, enabled: bool, position: int, content: array<string, mixed>}>
     */
    public function enabledSections(): array
    {
        return array_values(array_filter($this->sections(), fn (array $section): bool => $section['enabled']));
    }

    public function isEnabled(string $key): bool
    {
        return (bool) ($this->section($key)['enabled'] ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function content(string $key): array
    {
        return $this->section($key)['content'] ?? [];
    }

    /**
     * @return array<string, mixed>
     */
    public function settings(): array
    {
        return $this->content(self::SETTINGS_KEY);
    }

    /**
     * Menu links: the top of the page, then every enabled section with a menu label.
     *
     * @return list<array{label: string, href: string}>
     */
    public function navigation(): array
    {
        $links = [];
        $homeLabel = trim((string) ($this->settings()['home_label'] ?? ''));

        if ($homeLabel !== '') {
            $links[] = ['label' => $homeLabel, 'href' => '#top'];
        }

        foreach ($this->enabledSections() as $section) {
            $label = trim((string) ($section['content']['nav_label'] ?? ''));

            if ($section['anchor'] && $label !== '') {
                $links[] = ['label' => $label, 'href' => '#'.$section['anchor']];
            }
        }

        return $links;
    }

    /**
     * Inquiry form options as key => label maps.
     *
     * @return array{services: array<string, string>, budgets: array<string, string>, timelines: array<string, string>}
     */
    public function inquiryOptions(): array
    {
        $contact = $this->content('contact');
        $options = fn (string $name): array => collect($contact[$name] ?? [])
            ->filter(fn (array $option): bool => ($option['key'] ?? '') !== '')
            ->mapWithKeys(fn (array $option): array => [$option['key'] => $option['label'] ?: $option['key']])
            ->all();

        return [
            'services' => $options('services'),
            'budgets' => $options('budgets'),
            'timelines' => $options('timelines'),
        ];
    }

    /**
     * Absolute URL of the image used for social previews: the one chosen in
     * the site settings, else the hero's showreel image when it is an
     * uploaded or linked image, else a 1200 × 630 JPG of the studio shoot
     * (built-in images are WebP, which some platforms do not preview).
     */
    public function shareImage(): string
    {
        $chosen = $this->imageUrl((string) ($this->settings()['share_image'] ?? ''));

        if ($chosen !== null) {
            return $chosen;
        }

        $reel = $this->imageUrl((string) ($this->content('hero')['reel_image'] ?? ''));
        $isBuiltInWebp = $reel !== null && str_starts_with($reel, url('/')) && str_ends_with($reel, '.webp');

        return $reel !== null && ! $isBuiltInWebp ? $reel : asset('images/share-default.jpg');
    }

    /**
     * Absolute URL for an image field value (built-in image name, public
     * file, https link or "cloudinary:folder/id"), or null when it cannot be
     * resolved. $transform is applied to Cloudinary images.
     */
    public function imageUrl(string $value, string $transform = self::SHARE_IMAGE_TRANSFORM): ?string
    {
        $value = trim($value);

        if ($value !== '' && preg_match('/^[a-z0-9][a-z0-9-]*$/i', $value)) {
            $value = (string) (config("media.images.{$value}") ?? $value);
        }

        $cloudName = app(Cloudinary::class)->cloudName();

        return match (true) {
            $value === '' => null,
            str_starts_with($value, 'cloudinary:') => filled($cloudName)
                ? "https://res.cloudinary.com/{$cloudName}/image/upload/{$transform}/".ltrim(substr($value, 11), '/')
                : null,
            str_starts_with($value, 'https://'), str_starts_with($value, 'http://') => $value,
            str_starts_with($value, '/') => is_file(public_path(ltrim($value, '/'))) ? url($value) : null,
            is_file(public_path("images/studio/{$value}-lg.webp")) => asset("images/studio/{$value}-lg.webp"),
            default => null,
        };
    }

    /**
     * Browser and home-screen icons: the uploaded favicon, else the icons
     * made from the Sellbees mark in /public.
     *
     * @return array{icon: string, iconType: string|null, appleTouch: string, isCustom: bool}
     */
    public function icons(): array
    {
        $favicon = (string) ($this->settings()['favicon'] ?? '');
        $icon = $this->imageUrl($favicon, 'f_png,c_pad,b_transparent,w_96,h_96');

        if ($icon === null) {
            return ['icon' => url('/favicon-96x96.png'), 'iconType' => 'image/png', 'appleTouch' => url('/apple-touch-icon.png'), 'isCustom' => false];
        }

        $isCloudinary = str_starts_with($favicon, 'cloudinary:');
        $extension = mb_strtolower(pathinfo((string) parse_url($icon, PHP_URL_PATH), PATHINFO_EXTENSION));

        return [
            'icon' => $icon,
            'iconType' => match (true) {
                $isCloudinary, $extension === 'png' => 'image/png',
                $extension === 'svg' => 'image/svg+xml',
                in_array($extension, ['jpg', 'jpeg'], true) => 'image/jpeg',
                $extension === 'webp' => 'image/webp',
                $extension === 'ico' => 'image/x-icon',
                default => null,
            },
            'appleTouch' => $isCloudinary ? (string) $this->imageUrl($favicon, 'f_png,c_pad,b_white,w_180,h_180') : $icon,
            'isCustom' => true,
        ];
    }

    /**
     * Search and social metadata for a page, from the site settings and,
     * on a case study, the project itself.
     *
     * @param  array<string, mixed>  $page  The Inertia page object.
     * @return array{siteName: string, title: string, description: string, image: string, type: string, twitterHandle: string|null, indexable: bool, googleVerification: string|null}
     */
    public function seo(array $page = []): array
    {
        $settings = $this->settings();
        $siteName = (string) ($settings['name'] ?? config('app.name'));
        $tagline = trim((string) ($settings['tagline'] ?? ''));
        $description = trim((string) ($settings['seo_description'] ?? '')) ?: trim((string) ($settings['description'] ?? ''));
        $handle = ltrim(trim((string) ($settings['twitter_handle'] ?? '')), '@');

        $seo = [
            'siteName' => $siteName,
            'title' => trim((string) ($settings['seo_title'] ?? '')) ?: $siteName.($tagline !== '' ? " — {$tagline}" : ''),
            'description' => $description,
            'image' => $this->shareImage(),
            'type' => 'website',
            'twitterHandle' => $handle !== '' ? "@{$handle}" : null,
            'indexable' => (bool) ($settings['indexable'] ?? true),
            'googleVerification' => trim((string) ($settings['google_verification'] ?? '')) ?: null,
        ];

        $project = ($page['component'] ?? null) === 'Projects/Show' ? ($page['props']['project'] ?? null) : null;

        if (is_array($project)) {
            $seo['title'] = implode(' — ', array_filter([$project['title'] ?? '', $project['category'] ?? ''])).' | '.$siteName;
            $seo['description'] = trim((string) ($project['summary'] ?? '')) ?: $description;
            $seo['image'] = $this->imageUrl((string) ($project['image'] ?? '')) ?? $seo['image'];
            $seo['type'] = 'article';
        }

        $seo['description'] = Str::limit(preg_replace('/\s+/', ' ', $seo['description']) ?? '', 300);

        return $seo;
    }

    /**
     * Published projects in website order, or none when the "Featured
     * productions" section is switched off.
     *
     * @return list<array<string, mixed>>
     */
    public function projects(): array
    {
        if (! $this->isEnabled('featured_productions')) {
            return [];
        }

        return Project::query()
            ->published()
            ->ordered()
            ->get()
            ->map(fn (Project $project): array => $project->toPublicArray())
            ->all();
    }

    /**
     * Save edited content for a section, keeping only the fields it defines.
     *
     * @param  array<string, mixed>  $content
     */
    public function save(string $key, array $content): void
    {
        $definition = $this->definition($key);

        $section = SiteSection::query()->firstOrNew(['key' => $key]);
        $section->content = $this->sanitize($definition['fields'], $content);

        if (! $section->exists) {
            $section->position = $this->section($key)['position'] ?? 0;
            $section->is_enabled = true;
        }

        $section->save();
        $this->flush();
    }

    /**
     * Restore a section's content to the defaults, keeping its position and visibility.
     */
    public function reset(string $key): void
    {
        SiteSection::query()->where('key', $key)->update(['content' => null]);
        $this->flush();
    }

    /**
     * Save the page order and which sections are shown.
     *
     * @param  list<string>  $order
     * @param  list<string>  $enabled
     */
    public function updateLayout(array $order, array $enabled): void
    {
        foreach (array_values($order) as $position => $key) {
            if (! $this->exists($key) || $key === self::SETTINGS_KEY) {
                continue;
            }

            $section = SiteSection::query()->firstOrNew(['key' => $key]);
            $section->position = $position;
            $section->is_enabled = in_array($key, $enabled, true);
            $section->save();
        }

        $this->flush();
    }

    /**
     * Validation rules for a section's content, under the "content" key.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(string $key): array
    {
        return $this->fieldRules($this->definition($key)['fields'] ?? [], 'content');
    }

    /**
     * Human-readable names for validation messages.
     *
     * @return array<string, string>
     */
    public function attributes(string $key): array
    {
        return $this->fieldAttributes($this->definition($key)['fields'] ?? [], 'content');
    }

    /**
     * The field definitions of a section without their defaults, for the admin form.
     *
     * @return array<string, array<string, mixed>>
     */
    public function formFields(string $key): array
    {
        return $this->stripDefaults($this->definition($key)['fields'] ?? []);
    }

    public function flush(): void
    {
        Cache::forget($this->cacheKey());
        $this->resolved = null;
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private function resolve(): array
    {
        return $this->resolved ??= Cache::rememberForever($this->cacheKey(), fn (): array => $this->build());
    }

    /**
     * The cache key includes a fingerprint of the section definitions, so
     * editing config/sections.php (new fields, new defaults) takes effect
     * without clearing the cache by hand.
     */
    private function cacheKey(): string
    {
        return self::CACHE_KEY.':'.md5(serialize($this->definitions()));
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private function build(): array
    {
        $saved = SiteSection::query()->get()->keyBy('key');
        $sections = [];
        $index = 0;

        foreach ($this->definitions() as $key => $definition) {
            $row = $saved->get($key);
            $isLocked = (bool) ($definition['locked'] ?? false);

            $sections[$key] = [
                'key' => $key,
                'label' => $definition['label'] ?? $key,
                'description' => $definition['description'] ?? '',
                'anchor' => $definition['anchor'] ?? null,
                'locked' => $isLocked,
                'enabled' => $isLocked || ($row?->is_enabled ?? true),
                'position' => $row?->position ?? $index,
                'content' => $this->merge($definition['fields'] ?? [], $row?->content ?? []),
            ];

            $index++;
        }

        uasort($sections, fn (array $a, array $b): int => $a['position'] <=> $b['position']);

        return $sections;
    }

    /**
     * Saved values win field by field; missing fields fall back to their defaults.
     *
     * @param  array<string, array<string, mixed>>  $fields
     * @param  array<string, mixed>  $saved
     * @return array<string, mixed>
     */
    private function merge(array $fields, array $saved): array
    {
        $content = [];

        foreach ($fields as $name => $field) {
            $value = array_key_exists($name, $saved) ? $saved[$name] : ($field['default'] ?? $this->emptyValue($field));

            if ($field['type'] === 'list') {
                $value = array_values(array_map(
                    fn (mixed $item): array => $this->merge($field['fields'], is_array($item) ? $item : []),
                    is_array($value) ? $value : [],
                ));
            }

            $content[$name] = $value ?? $this->emptyValue($field);
        }

        return $content;
    }

    /**
     * Cast submitted values to their field types and drop anything undefined.
     *
     * @param  array<string, array<string, mixed>>  $fields
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    public function sanitize(array $fields, array $input): array
    {
        $clean = [];

        foreach ($fields as $name => $field) {
            $value = $input[$name] ?? null;

            $clean[$name] = match ($field['type']) {
                'toggle' => filter_var($value, FILTER_VALIDATE_BOOLEAN),
                'number' => is_numeric($value) ? $value + 0 : 0,
                'tags', 'images' => array_values(array_filter(
                    array_map(fn (mixed $entry): string => is_scalar($entry) ? trim((string) $entry) : '', is_array($value) ? $value : []),
                    fn (string $entry): bool => $entry !== '',
                )),
                'list' => array_values(array_map(
                    fn (mixed $item): array => $this->sanitize($field['fields'], is_array($item) ? $item : []),
                    is_array($value) ? $value : [],
                )),
                default => is_scalar($value) ? trim((string) $value) : '',
            };
        }

        return $clean;
    }

    /**
     * @param  array<string, array<string, mixed>>  $fields
     * @return array<string, array<int, mixed>>
     */
    public function fieldRules(array $fields, string $prefix): array
    {
        $rules = [];

        foreach ($fields as $name => $field) {
            $path = "{$prefix}.{$name}";
            $extra = $field['rules'] ?? [];
            $presence = in_array('required', $extra, true) ? [] : ['nullable'];
            $max = $field['max'] ?? 30;

            switch ($field['type']) {
                case 'toggle':
                    $rules[$path] = ['boolean'];
                    break;
                case 'number':
                    $rules[$path] = [...$presence, 'numeric', 'between:-1000000000,1000000000', ...$extra];
                    break;
                case 'textarea':
                    $rules[$path] = [...$presence, 'string', 'max:5000', ...$extra];
                    break;
                case 'link':
                    $rules[$path] = [...$presence, 'string', 'max:2048', 'regex:'.self::LINK_PATTERN, ...$extra];
                    break;
                case 'image':
                    $rules[$path] = [...$presence, 'string', 'max:2048', 'regex:'.self::IMAGE_PATTERN, ...$extra];
                    break;
                case 'youtube':
                    $rules[$path] = [...$presence, 'string', 'max:2048', 'regex:'.self::YOUTUBE_PATTERN, ...$extra];
                    break;
                case 'tags':
                    $rules[$path] = ['nullable', 'array', "max:{$max}"];
                    $rules["{$path}.*"] = ['nullable', 'string', 'max:255'];
                    break;
                case 'images':
                    $rules[$path] = ['nullable', 'array', "max:{$max}"];
                    $rules["{$path}.*"] = ['nullable', 'string', 'max:2048', 'regex:'.self::IMAGE_PATTERN];
                    break;
                case 'list':
                    $minimum = $field['min'] ?? 0;
                    $rules[$path] = [...($minimum > 0 ? ['required', 'array', "min:{$minimum}"] : ['nullable', 'array']), "max:{$max}"];
                    $rules = [...$rules, ...$this->fieldRules($field['fields'], "{$path}.*")];
                    break;
                default:
                    $rules[$path] = [...$presence, 'string', 'max:255', ...$extra];
            }
        }

        return $rules;
    }

    /**
     * @param  array<string, array<string, mixed>>  $fields
     * @return array<string, string>
     */
    public function fieldAttributes(array $fields, string $prefix): array
    {
        $attributes = [];

        foreach ($fields as $name => $field) {
            $path = "{$prefix}.{$name}";
            $attributes[$path] = mb_strtolower($field['label'] ?? $name);

            if (in_array($field['type'], ['tags', 'images'], true)) {
                $attributes["{$path}.*"] = mb_strtolower($field['label'] ?? $name).' entry';
            }

            if ($field['type'] === 'list') {
                $attributes = [...$attributes, ...$this->fieldAttributes($field['fields'], "{$path}.*")];
            }
        }

        return $attributes;
    }

    /**
     * Top-level defaults are dropped (the form receives the current content);
     * list sub-field defaults stay, so new items start with sensible values.
     *
     * @param  array<string, array<string, mixed>>  $fields
     * @return array<string, array<string, mixed>>
     */
    public function stripDefaults(array $fields, bool $isNested = false): array
    {
        return array_map(function (array $field) use ($isNested): array {
            $field['required'] = in_array('required', $field['rules'] ?? [], true);
            unset($field['rules']);

            if (! $isNested) {
                unset($field['default']);
            }

            if ($field['type'] === 'list') {
                $field['fields'] = $this->stripDefaults($field['fields'], true);
            }

            return $field;
        }, $fields);
    }

    private function emptyValue(array $field): mixed
    {
        return match ($field['type']) {
            'toggle' => false,
            'number' => 0,
            'tags', 'images', 'list' => [],
            default => '',
        };
    }
}
