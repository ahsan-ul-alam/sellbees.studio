<?php

use App\Models\Setting;
use App\Models\User;
use App\Support\Appearance;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->actingAs(User::factory()->create());
});

/**
 * A valid form submission: the defaults, with any overrides merged in.
 *
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function appearancePayload(array $overrides = []): array
{
    return array_replace_recursive(app(Appearance::class)->defaults(), $overrides);
}

function savedAppearance(): ?array
{
    return Setting::query()->where('key', Appearance::SETTING_KEY)->first()?->value;
}

test('guests cannot open or change the appearance settings', function () {
    auth()->logout();

    $this->get(route('admin.appearance.edit'))->assertRedirect(route('admin.login'));
    $this->put(route('admin.appearance.update'), appearancePayload())->assertRedirect(route('admin.login'));
    $this->delete(route('admin.appearance.destroy'))->assertRedirect(route('admin.login'));

    expect(savedAppearance())->toBeNull();
});

test('the appearance page shows the defaults when nothing is saved', function () {
    $this->get(route('admin.appearance.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Appearance')
            ->where('isCustomized', false)
            ->where('settings.preset', 'sellbees-night')
            ->where('settings.typography.heading_font', 'anton')
            ->where('settings.typography.body_font', 'instrument-sans')
            ->where('settings.colors.primary', '#ffc20e')
            ->where('settings.colors.background', '#0a0a0a')
            ->where('defaults.colors.primary', '#ffc20e')
            ->has('presets.paper-and-ink')
            ->has('fonts.poppins')
            ->has('colors.footer_text')
            ->has('contrastRules')
            ->has('fontFaces'));
});

test('saving stores the look and clears the cached settings', function () {
    $appearance = app(Appearance::class);

    expect($appearance->settings()['colors']['primary'])->toBe('#ffc20e')
        ->and(Cache::has(Appearance::CACHE_KEY))->toBeTrue();

    $this->put(route('admin.appearance.update'), appearancePayload([
        'preset' => 'custom',
        'typography' => ['heading_font' => 'poppins', 'heading_weight' => 800, 'heading_case' => 'none', 'body_font' => 'inter', 'body_weight' => 500, 'text_scale' => '1.06'],
        'colors' => ['primary' => '#5b8cff'],
    ]))
        ->assertRedirect()
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('success', 'Appearance saved — the website now uses the new look.');

    expect(Cache::has(Appearance::CACHE_KEY))->toBeFalse()
        ->and(savedAppearance())->toMatchArray(['preset' => 'custom'])
        ->and(savedAppearance()['typography'])->toMatchArray([
            'heading_font' => 'poppins',
            'heading_weight' => 800,
            'heading_case' => 'none',
            'body_font' => 'inter',
            'body_weight' => 500,
            'text_scale' => '1.06',
        ]);

    $fresh = app(Appearance::class);

    expect($fresh->settings()['colors']['primary'])->toBe('#5b8cff')
        ->and($fresh->settings()['typography']['heading_font'])->toBe('poppins')
        ->and($fresh->isCustomized())->toBeTrue();
});

test('colours typed in capitals or without a hash are accepted', function () {
    $this->put(route('admin.appearance.update'), appearancePayload([
        'colors' => ['primary' => 'FFAA00', 'accent' => '#FFC20E'],
    ]))->assertSessionHasNoErrors();

    expect(savedAppearance()['colors'])->toMatchArray(['primary' => '#ffaa00', 'accent' => '#ffc20e']);
});

test('invalid colours are refused', function (string $color) {
    $this->put(route('admin.appearance.update'), appearancePayload(['colors' => ['border' => $color]]))
        ->assertSessionHasErrors(['colors.border' => 'Use a 6-digit hex colour, like #ffc20e.']);

    expect(savedAppearance())->toBeNull();
})->with(['three digits' => '#fff', 'a name' => 'red', 'not hex' => '#gggggg', 'script' => '</style><script>']);

test('every colour is required', function () {
    $payload = appearancePayload();
    unset($payload['colors']['footer']);

    $this->put(route('admin.appearance.update'), $payload)->assertSessionHasErrors('colors.footer');
});

test('fonts must be offered for the role they are chosen for', function (string $field, string $font) {
    $this->put(route('admin.appearance.update'), appearancePayload(['typography' => [$field => $font]]))
        ->assertSessionHasErrors("typography.{$field}");

    expect(savedAppearance())->toBeNull();
})->with([
    'unknown heading font' => ['heading_font', 'comic-sans'],
    'monospace headings' => ['heading_font', 'jetbrains-mono'],
    'condensed body text' => ['body_font', 'anton'],
    'unknown navigation font' => ['nav_font', 'papyrus'],
]);

test('weights must exist for the chosen font', function () {
    $this->put(route('admin.appearance.update'), appearancePayload(['typography' => ['heading_font' => 'anton', 'heading_weight' => 700]]))
        ->assertSessionHasErrors(['typography.heading_weight' => 'That weight is not available for the heading font.']);

    $this->put(route('admin.appearance.update'), appearancePayload(['typography' => ['body_font' => 'lato', 'body_weight' => 500]]))
        ->assertSessionHasErrors(['typography.body_weight' => 'That weight is not available for the body font.']);
});

test('sizes and heading case must be one of the options', function () {
    $this->put(route('admin.appearance.update'), appearancePayload(['typography' => ['text_scale' => '3', 'heading_scale' => '0.1', 'heading_case' => 'lowercase']]))
        ->assertSessionHasErrors(['typography.text_scale', 'typography.heading_scale', 'typography.heading_case']);
});

test('unknown presets are refused', function () {
    $this->put(route('admin.appearance.update'), appearancePayload(['preset' => 'neon']))
        ->assertSessionHasErrors('preset');
});

test('palettes with unreadable text are refused', function () {
    $this->put(route('admin.appearance.update'), appearancePayload([
        'colors' => ['text' => '#222222', 'button_text' => '#ffc20e'],
    ]))->assertSessionHasErrors(['colors.text', 'colors.button_text']);

    $this->put(route('admin.appearance.update'), appearancePayload([
        'colors' => ['footer' => '#0a0a0a', 'footer_text' => '#8a8a8a'],
    ]))->assertSessionHasErrors('colors.footer_text');

    expect(savedAppearance())->toBeNull();
});

test('every built-in preset passes validation', function () {
    foreach (config('appearance.presets') as $key => $preset) {
        expect(app(Appearance::class)->contrastProblems($preset['colors']))->toBe([], "Preset {$key}");

        $this->put(route('admin.appearance.update'), appearancePayload(['preset' => $key, 'colors' => $preset['colors']]))
            ->assertSessionHasNoErrors();

        expect(savedAppearance()['colors'])->toBe($preset['colors'])
            ->and(savedAppearance()['preset'])->toBe($key);
    }
});

test('every preset sets every colour', function () {
    foreach (config('appearance.presets') as $key => $preset) {
        expect(array_keys($preset['colors']))->toEqualCanonicalizing(array_keys(config('appearance.colors')), "Preset {$key}");
    }
});

test('the first preset is the default palette', function () {
    $defaults = array_map(fn (array $color): string => $color['default'], config('appearance.colors'));

    expect(array_values(config('appearance.presets'))[0]['colors'])->toEqual($defaults);
});

test('resetting goes back to the original look', function () {
    app(Appearance::class)->save(appearancePayload(['colors' => ['primary' => '#5b8cff']]));
    expect(app(Appearance::class)->settings()['colors']['primary'])->toBe('#5b8cff');

    $this->delete(route('admin.appearance.destroy'))
        ->assertRedirect()
        ->assertInertiaFlash('success', 'Appearance reset to the original Sellbees look.');

    expect(savedAppearance())->toBeNull()
        ->and(Cache::has(Appearance::CACHE_KEY))->toBeFalse()
        ->and(app(Appearance::class)->settings())->toEqual(app(Appearance::class)->defaults());
});

test('saved values no longer offered fall back to the defaults', function () {
    Setting::query()->create(['key' => Appearance::SETTING_KEY, 'value' => [
        'preset' => 'retired-preset',
        'typography' => ['heading_font' => 'removed-font', 'heading_weight' => 300, 'body_font' => 'anton', 'text_scale' => '9', 'unexpected' => 'x'],
        'colors' => ['primary' => 'url(evil)', 'accent' => '#ABCDEF', 'unknown' => '#000000'],
    ]]);

    $settings = app(Appearance::class)->settings();

    expect($settings['preset'])->toBeNull()
        ->and($settings['typography'])->toEqual(config('appearance.typography_defaults'))
        ->and($settings['colors']['primary'])->toBe('#ffc20e')
        ->and($settings['colors']['accent'])->toBe('#abcdef')
        ->and($settings['colors'])->not->toHaveKey('unknown');
});
