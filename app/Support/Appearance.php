<?php

namespace App\Support;

use App\Models\Setting;
use Illuminate\Foundation\Vite;
use Illuminate\Foundation\ViteFonts;
use Illuminate\Support\Facades\Cache;
use Throwable;

/**
 * The public website's look: fonts, type scale and colours chosen in
 * Admin → Appearance, turned into CSS variables (design tokens) that
 * resources/css/app.css and every component read. The admin panel itself
 * keeps the original palette.
 *
 * @phpstan-type Typography array{heading_font: string, heading_weight: int, heading_case: string, body_font: string, body_weight: int, nav_font: string, text_scale: string, heading_scale: string}
 * @phpstan-type Settings array{preset: string|null, typography: Typography, colors: array<string, string>}
 */
class Appearance
{
    public const string SETTING_KEY = 'appearance';

    public const string CACHE_KEY = 'appearance.settings';

    public const string CUSTOM_PRESET = 'custom';

    public const array BODY_WEIGHTS = [400, 500];

    /**
     * The original look, which the admin panel always uses.
     */
    public const array ADMIN_FONT_ALIASES = ['anton', 'instrument-sans', 'jetbrains-mono', 'caveat'];

    /**
     * @var Settings|null
     */
    private ?array $settings = null;

    /**
     * @return Settings
     */
    public function defaults(): array
    {
        return [
            'preset' => array_key_first(config('appearance.presets')),
            'typography' => config('appearance.typography_defaults'),
            'colors' => array_map(fn (array $color): string => $color['default'], config('appearance.colors')),
        ];
    }

    /**
     * The saved settings, cached until they change, with anything no longer
     * offered (a removed font, an unknown colour) replaced by its default.
     *
     * @return Settings
     */
    public function settings(): array
    {
        return $this->settings ??= $this->normalize(Cache::rememberForever(
            self::CACHE_KEY,
            fn (): array => Setting::query()->where('key', self::SETTING_KEY)->first()?->value ?? [],
        ));
    }

    public function isCustomized(): bool
    {
        return Setting::query()->where('key', self::SETTING_KEY)->exists();
    }

    /**
     * @param  array<string, mixed>  $values  Validated by UpdateAppearanceRequest.
     */
    public function save(array $values): void
    {
        Setting::query()->updateOrCreate(['key' => self::SETTING_KEY], ['value' => $this->normalize($values)]);

        $this->forgetCached();
    }

    /**
     * Go back to the original look.
     */
    public function reset(): void
    {
        Setting::query()->where('key', self::SETTING_KEY)->delete();

        $this->forgetCached();
    }

    /**
     * @param  array<string, mixed>  $saved
     * @return Settings
     */
    public function normalize(array $saved): array
    {
        $defaults = $this->defaults();
        $fonts = config('appearance.fonts');
        $typography = [...$defaults['typography'], ...array_intersect_key((array) ($saved['typography'] ?? []), $defaults['typography'])];

        foreach (['heading_font' => 'heading', 'body_font' => 'body', 'nav_font' => 'nav'] as $field => $role) {
            if (! in_array($role, $fonts[$typography[$field]]['roles'] ?? [], true)) {
                $typography[$field] = $defaults['typography'][$field];
            }
        }

        $headingFont = $fonts[$typography['heading_font']];
        $typography['heading_weight'] = in_array((int) $typography['heading_weight'], $headingFont['weights'], true)
            ? (int) $typography['heading_weight']
            : $headingFont['heading_weight'];

        $typography['body_weight'] = in_array((int) $typography['body_weight'], $this->bodyWeights($typography['body_font']), true)
            ? (int) $typography['body_weight']
            : 400;

        foreach (['text_scale' => 'text_scales', 'heading_scale' => 'heading_scales', 'heading_case' => 'heading_cases'] as $field => $options) {
            $typography[$field] = (string) $typography[$field];

            if (! array_key_exists($typography[$field], config("appearance.{$options}"))) {
                $typography[$field] = $defaults['typography'][$field];
            }
        }

        $colors = $defaults['colors'];

        foreach ((array) ($saved['colors'] ?? []) as $key => $color) {
            if (array_key_exists($key, $colors) && ColorContrast::isHex($color)) {
                $colors[$key] = mb_strtolower($color);
            }
        }

        $preset = array_key_exists('preset', $saved) ? $saved['preset'] : $defaults['preset'];

        return [
            'preset' => is_string($preset) && ($preset === self::CUSTOM_PRESET || array_key_exists($preset, config('appearance.presets'))) ? $preset : null,
            'typography' => $typography,
            'colors' => $colors,
        ];
    }

    /**
     * Body text weights a font offers.
     *
     * @return list<int>
     */
    public function bodyWeights(string $font): array
    {
        return array_values(array_intersect(self::BODY_WEIGHTS, config("appearance.fonts.{$font}.weights", [])));
    }

    /**
     * The CSS variables for the given settings, or the saved ones.
     *
     * @param  Settings|null  $settings
     * @return array<string, string>
     */
    public function variables(?array $settings = null): array
    {
        $settings ??= $this->settings();
        $typography = $settings['typography'];
        $colors = $settings['colors'];
        $fonts = config('appearance.fonts');
        $heading = $fonts[$typography['heading_font']];

        $variables = [
            '--font-display' => $heading['stack'],
            '--font-sans' => $fonts[$typography['body_font']]['stack'],
            '--font-mono' => $fonts[$typography['nav_font']]['stack'],
            '--heading-weight' => (string) $typography['heading_weight'],
            '--heading-leading' => $heading['leading'],
            '--heading-tracking' => $heading['tracking'],
            '--heading-case' => $typography['heading_case'],
            '--body-weight' => (string) $typography['body_weight'],
            '--text-scale' => $typography['text_scale'],
            '--heading-scale' => $typography['heading_scale'],
        ];

        foreach (config('appearance.colors') as $key => $color) {
            $variables[$color['variable']] = $colors[$key];
        }

        $variables['--color-on-ember'] = ColorContrast::readableTextOn($colors['primary']);
        $variables['--color-on-secondary'] = ColorContrast::readableTextOn($colors['secondary']);

        return $variables;
    }

    /**
     * The stylesheet that applies the saved look to the public website. Every
     * value comes from config or is a validated #rrggbb colour.
     */
    public function css(): string
    {
        $declarations = collect($this->variables())
            ->map(fn (string $value, string $name): string => "{$name}:{$value}")
            ->prepend('color-scheme:'.$this->colorScheme())
            ->implode(';');

        return str_replace('<', '', ":root:not(.admin-ui){{$declarations}}");
    }

    /**
     * "light" or "dark", from the background colour.
     */
    public function colorScheme(): string
    {
        return ColorContrast::isLight($this->settings()['colors']['background']) ? 'light' : 'dark';
    }

    /**
     * Which logo each part of the website needs: the one made for "light" or
     * for "dark" surfaces.
     *
     * @return array{headerSurface: string, pageSurface: string, footerSurface: string}
     */
    public function surfaces(): array
    {
        $colors = $this->settings()['colors'];
        $surface = fn (string $color): string => ColorContrast::isLight($color) ? 'light' : 'dark';

        return [
            'headerSurface' => $surface($colors['secondary']),
            'pageSurface' => $surface($colors['background']),
            'footerSurface' => $surface($colors['footer']),
        ];
    }

    public function themeColor(): string
    {
        return $this->settings()['colors']['background'];
    }

    /**
     * The fonts the public website loads: only the chosen ones.
     *
     * @return list<string>
     */
    public function fontAliases(): array
    {
        $typography = $this->settings()['typography'];

        return $this->builtFontAliases([
            $typography['heading_font'],
            $typography['body_font'],
            $typography['nav_font'],
            ...config('appearance.fixed_fonts'),
        ]);
    }

    /**
     * @return list<string>
     */
    public function adminFontAliases(): array
    {
        return $this->builtFontAliases(self::ADMIN_FONT_ALIASES);
    }

    /**
     * The @font-face rules for the given fonts, for the admin live preview.
     * Font files are only downloaded once text actually uses them.
     *
     * @param  list<string>  $aliases
     */
    public function fontFaceCss(array $aliases): string
    {
        $aliases = $this->builtFontAliases($aliases);

        if ($aliases === []) {
            return '';
        }

        try {
            return (new ViteFonts)->resolveStyleContent($this->fontManifest() ?? [], $aliases, 'build');
        } catch (Throwable $exception) {
            report($exception);

            return '';
        }
    }

    /**
     * Keep only fonts present in the current front-end build, so a stale
     * build can never take the website down; missing ones fall back to the
     * next font in the CSS stack.
     *
     * @param  list<string>  $aliases
     * @return list<string>
     */
    private function builtFontAliases(array $aliases): array
    {
        $built = array_keys($this->fontManifest()['style']['familyStyles'] ?? []);

        return array_values(array_unique(array_filter($aliases, fn (string $alias): bool => in_array($alias, $built, true))));
    }

    /**
     * @return array<string, mixed>|null
     */
    private function fontManifest(): ?array
    {
        $vite = app(Vite::class);

        try {
            return (new ViteFonts)->manifest($vite->isRunningHot(), 'build', 'fonts-manifest.json', $vite->hotFile());
        } catch (Throwable $exception) {
            report($exception);

            return null;
        }
    }

    /**
     * Readability problems with a palette, one per colour that needs changing.
     *
     * @param  array<string, string>  $colors
     * @return array<string, string> Colour key => message.
     */
    public function contrastProblems(array $colors): array
    {
        $problems = [];
        $describe = fn (string $what, float $ratio, float $minimum): string => sprintf(
            'Too little contrast for %s: %s:1 — it needs at least %s:1.',
            $what,
            number_format(floor($ratio * 10) / 10, 1),
            rtrim(rtrim(number_format($minimum, 1), '0'), '.'),
        );

        foreach (config('appearance.contrast') as [$foreground, $background, $minimum, $what]) {
            if (! isset($colors[$foreground], $colors[$background]) || isset($problems[$foreground])) {
                continue;
            }

            $ratio = ColorContrast::ratio($colors[$foreground], $colors[$background]);

            if ($ratio < $minimum) {
                $problems[$foreground] = $describe($what, $ratio, $minimum);
            }
        }

        foreach (['primary' => 'labels on primary-coloured badges', 'secondary' => 'menu links on the header bar'] as $key => $what) {
            if (isset($colors[$key]) && ! isset($problems[$key])) {
                $ratio = ColorContrast::ratio(ColorContrast::readableTextOn($colors[$key]), $colors[$key]);

                if ($ratio < 4.5) {
                    $problems[$key] = $describe($what, $ratio, 4.5);
                }
            }
        }

        if (isset($colors['footer_text'], $colors['footer']) && ! isset($problems['footer_text'])) {
            $links = ColorContrast::mix($colors['footer_text'], $colors['footer'], config('appearance.footer_link_strength'));
            $ratio = ColorContrast::ratio($links, $colors['footer']);

            if ($ratio < 4.5) {
                $problems['footer_text'] = $describe('footer links (a softer shade of the footer text)', $ratio, 4.5);
            }
        }

        return $problems;
    }

    private function forgetCached(): void
    {
        Cache::forget(self::CACHE_KEY);

        $this->settings = null;
    }
}
