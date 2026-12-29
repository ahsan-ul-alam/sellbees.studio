<?php

use App\Models\Setting;
use App\Models\User;
use App\Support\Cloudinary;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    config([
        'media.cloudinary_cloud_name' => null,
        'media.cloudinary_api_key' => null,
        'media.cloudinary_api_secret' => null,
        'media.cloudinary_folder' => 'sellbees-studio',
    ]);

    $this->actingAs(User::factory()->create());
});

/**
 * @return array<string, string>
 */
function cloudinaryForm(array $overrides = []): array
{
    return [
        'cloud_name' => 'sellbees',
        'api_key' => '123456789012345',
        'api_secret' => 'abcDEF_secret-123',
        'folder' => 'sellbees-studio',
        ...$overrides,
    ];
}

test('the settings page shows the saved values but never the secret', function () {
    app(Cloudinary::class)->save(cloudinaryForm());

    $this->get(route('admin.cloudinary.edit'))
        ->assertOk()
        ->assertDontSee('abcDEF_secret-123')
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Cloudinary')
            ->where('settings.cloudName', 'sellbees')
            ->where('settings.apiKey', '123456789012345')
            ->where('settings.hasSecret', true)
            ->missing('settings.apiSecret')
            ->where('status.canUpload', true)
            ->where('status.savedInAdmin', true)
        );
});

test('saving stores the credentials encrypted and checks the connection', function () {
    Http::fake(['api.cloudinary.com/v1_1/sellbees/ping' => Http::response(['status' => 'ok'])]);

    $this->put(route('admin.cloudinary.update'), cloudinaryForm())
        ->assertRedirect()
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('success', 'Saved. Connected to Cloudinary — uploads are ready.');

    Http::assertSent(fn (Request $request) => $request->url() === 'https://api.cloudinary.com/v1_1/sellbees/ping'
        && $request->hasHeader('Authorization', 'Basic '.base64_encode('123456789012345:abcDEF_secret-123')));

    expect(DB::table('settings')->value('value'))->not->toContain('abcDEF_secret-123')
        ->and(Setting::first()->value['api_secret'])->toBe('abcDEF_secret-123');
});

test('a failed connection check is reported but the settings are kept', function () {
    Http::fake(['api.cloudinary.com/*' => Http::response(['error' => ['message' => 'Invalid']], 401)]);

    $this->put(route('admin.cloudinary.update'), cloudinaryForm())
        ->assertSessionHasErrors(['connection' => 'Saved, but the connection check failed: Cloudinary rejected the API key or secret.']);

    expect(app(Cloudinary::class)->canUpload())->toBeTrue();
});

test('leaving the secret empty keeps the saved one', function () {
    Http::fake();
    app(Cloudinary::class)->save(cloudinaryForm());

    $this->put(route('admin.cloudinary.update'), cloudinaryForm(['api_secret' => '', 'folder' => 'new-folder']))->assertSessionHasNoErrors();

    expect(Setting::first()->value)
        ->api_secret->toBe('abcDEF_secret-123')
        ->folder->toBe('new-folder');
});

test('the secret is required when none is saved yet', function () {
    $this->put(route('admin.cloudinary.update'), cloudinaryForm(['api_secret' => '']))->assertSessionHasErrors('api_secret');

    expect(Setting::count())->toBe(0);
});

test('credentials with unexpected characters are rejected', function (string $field, string $value) {
    $this->put(route('admin.cloudinary.update'), cloudinaryForm([$field => $value]))->assertSessionHasErrors($field);
})->with([
    'cloud name with a slash' => ['cloud_name', 'sell/bees'],
    'cloud name with a space' => ['cloud_name', 'sell bees'],
    'folder going up a level' => ['folder', '../other'],
]);

test('the connection can be tested', function () {
    Http::fake(['api.cloudinary.com/v1_1/sellbees/ping' => Http::response(status: 404)]);
    app(Cloudinary::class)->save(cloudinaryForm());

    $this->post(route('admin.cloudinary.test'))->assertSessionHasErrors(['connection' => 'Cloudinary does not know that cloud name.']);
});

test('the saved settings can be removed', function () {
    app(Cloudinary::class)->save(cloudinaryForm());

    $this->delete(route('admin.cloudinary.destroy'))->assertRedirect();

    expect(Setting::count())->toBe(0)
        ->and(app(Cloudinary::class)->canUpload())->toBeFalse();
});

test('the cloud name saved in the admin panel is used by the website', function () {
    app(Cloudinary::class)->save(cloudinaryForm(['cloud_name' => 'from-admin']));

    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->where('media.cloudinaryCloudName', 'from-admin'));
});

test('the .env credentials are used until settings are saved in the admin panel', function () {
    config(['media.cloudinary_cloud_name' => 'from-env', 'media.cloudinary_api_key' => '1', 'media.cloudinary_api_secret' => 'secret']);

    expect(app(Cloudinary::class))
        ->cloudName()->toBe('from-env')
        ->canUpload()->toBeTrue()
        ->isSavedInAdmin()->toBeFalse();
});

test('guests cannot see or change the Cloudinary settings', function () {
    auth()->logout();

    $this->get(route('admin.cloudinary.edit'))->assertRedirect(route('admin.login'));
    $this->put(route('admin.cloudinary.update'), cloudinaryForm())->assertRedirect(route('admin.login'));
    $this->post(route('admin.cloudinary.test'))->assertRedirect(route('admin.login'));
    $this->delete(route('admin.cloudinary.destroy'))->assertRedirect(route('admin.login'));

    expect(Setting::count())->toBe(0);
});
