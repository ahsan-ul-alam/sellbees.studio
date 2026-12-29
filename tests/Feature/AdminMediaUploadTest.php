<?php

use App\Models\User;
use App\Support\Cloudinary;
use App\Support\SiteContent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    config([
        'media.cloudinary_cloud_name' => null,
        'media.cloudinary_api_key' => null,
        'media.cloudinary_api_secret' => null,
    ]);
    Storage::fake('public');

    $this->actingAs(User::factory()->create());
});

/**
 * The value of one part of a multipart request.
 */
function multipartValue(Request $request, string $name): mixed
{
    return collect($request->data())->firstWhere('name', $name)['contents'] ?? null;
}

test('without Cloudinary, uploads are stored on the website', function () {
    Http::fake();

    $response = $this->postJson(route('admin.media.upload'), ['file' => UploadedFile::fake()->image('photo.jpg', 1600, 900)])
        ->assertCreated()
        ->assertJsonPath('storedIn', 'local');

    $url = $response->json('url');

    expect($url)->toStartWith('/storage/uploads/')->toEndWith('.jpg');
    Storage::disk('public')->assertExists(str($url)->after('/storage/')->toString());
    Http::assertNothingSent();
});

test('a website upload can be saved in an image field', function () {
    $url = $this->postJson(route('admin.media.upload'), ['file' => UploadedFile::fake()->image('logo.png')])->json('url');

    $content = app(SiteContent::class)->content('site');
    $content['logo'] = $url;

    $this->put(route('admin.sections.update', 'site'), ['content' => $content])->assertSessionHasNoErrors();
});

test('with Cloudinary, uploads are signed and sent to the account', function () {
    $this->freezeTime();
    app(Cloudinary::class)->save(['cloud_name' => 'sellbees', 'api_key' => '1234', 'api_secret' => 'shh', 'folder' => 'studio']);

    Http::fake(['api.cloudinary.com/v1_1/sellbees/image/upload' => Http::response([
        'secure_url' => 'https://res.cloudinary.com/sellbees/image/upload/v1/studio/abc.jpg',
    ])]);

    $this->postJson(route('admin.media.upload'), ['file' => UploadedFile::fake()->image('photo.jpg')])
        ->assertCreated()
        ->assertJson(['url' => 'https://res.cloudinary.com/sellbees/image/upload/v1/studio/abc.jpg', 'storedIn' => 'cloudinary']);

    $timestamp = (string) now()->getTimestamp();

    Http::assertSent(fn (Request $request) => $request->url() === 'https://api.cloudinary.com/v1_1/sellbees/image/upload'
        && $request->hasFile('file')
        && multipartValue($request, 'api_key') === '1234'
        && multipartValue($request, 'folder') === 'studio'
        && multipartValue($request, 'timestamp') === $timestamp
        && multipartValue($request, 'signature') === sha1("folder=studio&timestamp={$timestamp}shh"));

    expect(Storage::disk('public')->allFiles())->toBeEmpty();
});

test('a Cloudinary error is shown on the field', function () {
    app(Cloudinary::class)->save(['cloud_name' => 'sellbees', 'api_key' => '1234', 'api_secret' => 'shh', 'folder' => '']);
    Http::fake(['api.cloudinary.com/*' => Http::response(['error' => ['message' => 'Invalid Signature']], 401)]);

    $this->postJson(route('admin.media.upload'), ['file' => UploadedFile::fake()->image('photo.jpg')])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['file' => 'Cloudinary did not accept the upload: Invalid Signature']);
});

test('only images up to 10 MB are accepted', function (UploadedFile $file) {
    $this->postJson(route('admin.media.upload'), ['file' => $file])->assertJsonValidationErrors('file');

    expect(Storage::disk('public')->allFiles())->toBeEmpty();
})->with([
    'a PDF' => fn () => UploadedFile::fake()->create('brief.pdf', 100, 'application/pdf'),
    'an SVG' => fn () => UploadedFile::fake()->createWithContent('logo.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
    'a PHP file named like an image' => fn () => UploadedFile::fake()->createWithContent('shell.jpg', '<?php echo 1;'),
    'an 11 MB image' => fn () => UploadedFile::fake()->image('huge.jpg')->size(11 * 1024),
]);

test('guests cannot upload', function () {
    auth()->logout();

    $this->post(route('admin.media.upload'), ['file' => UploadedFile::fake()->image('photo.jpg')])->assertRedirect(route('admin.login'));

    expect(Storage::disk('public')->allFiles())->toBeEmpty();
});
