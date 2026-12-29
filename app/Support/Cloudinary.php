<?php

namespace App\Support;

use App\Models\Setting;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * The studio's Cloudinary account: credentials saved in the admin panel
 * (falling back to config/media.php), signed image uploads and a
 * connection check. Talks to Cloudinary's REST API directly.
 */
class Cloudinary
{
    public const string SETTING_KEY = 'cloudinary';

    private const string API_BASE = 'https://api.cloudinary.com/v1_1';

    private const int TIMEOUT_SECONDS = 60;

    /**
     * @var array{cloud_name: string, api_key: string, api_secret: string, folder: string}|null
     */
    private ?array $credentials = null;

    /**
     * @return array{cloud_name: string, api_key: string, api_secret: string, folder: string}
     */
    public function credentials(): array
    {
        if ($this->credentials !== null) {
            return $this->credentials;
        }

        $saved = Setting::query()->where('key', self::SETTING_KEY)->first()?->value ?? [];

        return $this->credentials = [
            'cloud_name' => (string) ($saved['cloud_name'] ?? config('media.cloudinary_cloud_name') ?? ''),
            'api_key' => (string) ($saved['api_key'] ?? config('media.cloudinary_api_key') ?? ''),
            'api_secret' => (string) ($saved['api_secret'] ?? config('media.cloudinary_api_secret') ?? ''),
            'folder' => (string) ($saved['folder'] ?? config('media.cloudinary_folder') ?? ''),
        ];
    }

    public function cloudName(): ?string
    {
        return $this->credentials()['cloud_name'] ?: null;
    }

    /**
     * Whether uploads can go to Cloudinary: cloud name, API key and secret are all set.
     */
    public function canUpload(): bool
    {
        $credentials = $this->credentials();

        return $credentials['cloud_name'] !== '' && $credentials['api_key'] !== '' && $credentials['api_secret'] !== '';
    }

    /**
     * Whether the credentials come from the admin panel rather than the .env file.
     */
    public function isSavedInAdmin(): bool
    {
        return Setting::query()->where('key', self::SETTING_KEY)->exists();
    }

    /**
     * Save credentials from the admin panel. An empty secret keeps the saved one.
     *
     * @param  array{cloud_name: string, api_key: string, api_secret?: string|null, folder?: string|null}  $values
     */
    public function save(array $values): void
    {
        $secret = ($values['api_secret'] ?? '') !== '' ? $values['api_secret'] : $this->credentials()['api_secret'];

        Setting::query()->updateOrCreate(['key' => self::SETTING_KEY], ['value' => [
            'cloud_name' => $values['cloud_name'],
            'api_key' => $values['api_key'],
            'api_secret' => $secret,
            'folder' => trim((string) ($values['folder'] ?? ''), '/'),
        ]]);

        $this->credentials = null;
    }

    /**
     * Forget the credentials saved in the admin panel.
     */
    public function forget(): void
    {
        Setting::query()->where('key', self::SETTING_KEY)->delete();

        $this->credentials = null;
    }

    /**
     * Check the credentials against Cloudinary's API.
     *
     * @return array{ok: bool, message: string}
     */
    public function ping(): array
    {
        if (! $this->canUpload()) {
            return ['ok' => false, 'message' => 'Add your cloud name, API key and API secret first.'];
        }

        $credentials = $this->credentials();

        try {
            $response = Http::timeout(15)
                ->withBasicAuth($credentials['api_key'], $credentials['api_secret'])
                ->get(self::API_BASE."/{$credentials['cloud_name']}/ping");
        } catch (ConnectionException) {
            return ['ok' => false, 'message' => 'Could not reach Cloudinary. Check your internet connection and try again.'];
        }

        return match (true) {
            $response->successful() => ['ok' => true, 'message' => 'Connected to Cloudinary — uploads are ready.'],
            in_array($response->status(), [401, 403], true) => ['ok' => false, 'message' => 'Cloudinary rejected the API key or secret.'],
            $response->status() === 404 => ['ok' => false, 'message' => 'Cloudinary does not know that cloud name.'],
            default => ['ok' => false, 'message' => 'Cloudinary answered with an error ('.$response->status().'). Try again in a moment.'],
        };
    }

    /**
     * Upload an image with a signed request and return its https delivery URL.
     *
     * @throws RuntimeException when Cloudinary is not set up or the upload fails
     */
    public function upload(UploadedFile $file): string
    {
        if (! $this->canUpload()) {
            throw new RuntimeException('Cloudinary is not set up.');
        }

        $credentials = $this->credentials();
        $params = array_filter([
            'folder' => $credentials['folder'],
            'timestamp' => (string) now()->getTimestamp(),
        ], fn (string $value): bool => $value !== '');

        try {
            $response = Http::timeout(self::TIMEOUT_SECONDS)
                ->attach('file', $file->get(), $file->getClientOriginalName())
                ->post(self::API_BASE."/{$credentials['cloud_name']}/image/upload", [
                    ...$params,
                    'api_key' => $credentials['api_key'],
                    'signature' => $this->sign($params, $credentials['api_secret']),
                ]);
        } catch (ConnectionException) {
            throw new RuntimeException('Could not reach Cloudinary. Check your internet connection and try again.');
        }

        $url = $response->json('secure_url');

        if (! $response->successful() || ! is_string($url)) {
            throw new RuntimeException('Cloudinary did not accept the upload: '.($response->json('error.message') ?? 'error '.$response->status()));
        }

        return $url;
    }

    /**
     * Cloudinary request signature: the parameters sorted by name as
     * "a=1&b=2", followed by the API secret, hashed with SHA-1.
     *
     * @param  array<string, string>  $params
     */
    public function sign(array $params, string $secret): string
    {
        ksort($params);

        return sha1(urldecode(http_build_query($params)).$secret);
    }
}
