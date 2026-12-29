<?php

use App\Models\User;
use App\Support\Appearance;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

/**
 * @return array<string, mixed>
 */
function presetLook(string $preset, array $typography = []): array
{
    $appearance = app(Appearance::class);

    return [
        'preset' => $preset,
        'typography' => [...$appearance->defaults()['typography'], ...$typography],
        'colors' => config("appearance.presets.{$preset}.colors"),
    ];
}

function builtFonts(): array
{
    $manifest = public_path('build/fonts-manifest.json');

    return is_file($manifest) ? array_keys(json_decode(file_get_contents($manifest), true)['style']['familyStyles'] ?? []) : [];
}

test('the public website uses the original look by default', function () {
    $html = $this->get(route('home'))->assertOk()->getContent();

    expect($html)
        ->toContain('<style id="site-theme">:root:not(.admin-ui){color-scheme:dark;')
        ->toContain('--color-ember:#ffc20e')
        ->toContain('--color-ink:#0a0a0a')
        ->toContain('--color-on-secondary:#111111')
        ->toContain("--font-display:'Anton'")
        ->toContain('--heading-case:uppercase')
        ->toContain('<meta name="theme-color" content="#0a0a0a">')
        ->not->toContain('class="scroll-smooth admin-ui"');
});

test('a saved look is applied to the public website', function () {
    app(Appearance::class)->save(presetLook('paper-and-ink', [
        'heading_font' => 'montserrat',
        'heading_weight' => 800,
        'heading_case' => 'none',
        'body_font' => 'dm-sans',
        'heading_scale' => '1.08',
    ]));

    $html = $this->get(route('home'))->assertOk()->getContent();

    expect($html)
        ->toContain('color-scheme:light')
        ->toContain('--color-ink:#f6f4ef')
        ->toContain('--color-ember:#a37400')
        ->toContain('--color-secondary:#161513')
        ->toContain('--color-on-secondary:#ffffff')
        ->toContain("--font-display:'Montserrat'")
        ->toContain("--font-sans:'DM Sans'")
        ->toContain('--heading-weight:800')
        ->toContain('--heading-case:none')
        ->toContain('--heading-scale:1.08')
        ->toContain('<meta name="theme-color" content="#f6f4ef">')
        ->toContain('<meta name="color-scheme" content="light">');
});

test('the logo variant follows the header, page and footer colours', function () {
    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page
        ->where('theme.headerSurface', 'light')
        ->where('theme.pageSurface', 'dark')
        ->where('theme.footerSurface', 'dark'));

    app(Appearance::class)->save(presetLook('paper-and-ink'));

    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page
        ->where('theme.headerSurface', 'dark')
        ->where('theme.pageSurface', 'light')
        ->where('theme.footerSurface', 'dark'));
});

test('the admin panel keeps its original look', function () {
    app(Appearance::class)->save(presetLook('paper-and-ink'));

    $this->actingAs(User::factory()->create());

    $html = $this->get(route('admin.dashboard'))->assertOk()->getContent();

    expect($html)
        ->toContain('class="scroll-smooth admin-ui"')
        ->toContain('<meta name="theme-color" content="#0a0a0a">')
        ->not->toContain('<meta name="color-scheme" content="light">');
});

test('only the chosen fonts are loaded on the public website', function () {
    $built = builtFonts();

    if (! in_array('poppins', $built, true) || ! in_array('lato', $built, true)) {
        $this->markTestSkipped('Run npm run build to build the selectable fonts.');
    }

    app(Appearance::class)->save(presetLook('sellbees-night', ['heading_font' => 'poppins', 'heading_weight' => 700, 'body_font' => 'lato']));

    $appearance = app(Appearance::class);

    expect($appearance->fontAliases())->toEqualCanonicalizing(['poppins', 'lato', 'jetbrains-mono', 'caveat'])
        ->and($appearance->adminFontAliases())->toEqualCanonicalizing(Appearance::ADMIN_FONT_ALIASES)
        ->and($appearance->fontFaceCss(['poppins']))->toContain('Poppins')
        ->and($appearance->fontFaceCss(['not-a-font']))->toBe('');

    $this->get(route('home'))->assertOk()->assertSee('Poppins', false);
});

test('the theme stylesheet cannot break out of its style tag', function () {
    expect(app(Appearance::class)->css())->not->toContain('<');
});

test('each colour setting drives its CSS variable', function () {
    $variables = app(Appearance::class)->variables();

    foreach (config('appearance.colors') as $color) {
        expect($variables)->toHaveKey($color['variable'], $color['default']);
    }
});
