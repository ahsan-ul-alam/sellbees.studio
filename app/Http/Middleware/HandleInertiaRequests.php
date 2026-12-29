<?php

namespace App\Http\Middleware;

use App\Models\ProjectInquiry;
use App\Support\Appearance;
use App\Support\Cloudinary;
use App\Support\SiteContent;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $content = app(SiteContent::class);
        $settings = $content->settings();
        $services = $content->isEnabled('services') ? $content->content('services')['items'] ?? [] : [];
        $seo = $content->seo();

        return [
            ...parent::share($request),
            'studio' => [
                'name' => $settings['name'],
                'tagline' => $settings['tagline'],
                'description' => $settings['description'],
                'seoTitle' => $seo['title'],
                'seoDescription' => $seo['description'],
                'contact' => [
                    'email' => $settings['email'],
                    'phone' => $settings['phone'],
                    'location' => $settings['location'],
                    'hours' => $settings['hours'],
                ],
                'socials' => $settings['socials'],
                'url' => config('app.url'),
                'navigation' => $content->navigation(),
                'services' => array_values(array_filter(array_column($services, 'title'))),
                'ctaLabel' => $settings['cta_label'],
                'ctaLink' => $settings['cta_link'],
                'footerCtaLabel' => $settings['footer_cta_label'],
                'logo' => ($settings['logo'] ?? '') ?: null,
                'shareImage' => $content->shareImage(),
            ],
            'theme' => app(Appearance::class)->surfaces(),
            'auth' => [
                'user' => fn () => $request->user()?->only('name', 'email'),
            ],
            'admin' => fn () => $request->user() === null ? null : [
                'unreadInquiries' => ProjectInquiry::query()->unread()->count(),
                'uploadsTo' => app(Cloudinary::class)->canUpload() ? 'cloudinary' : 'local',
            ],
            'media' => [
                'cloudinaryCloudName' => app(Cloudinary::class)->cloudName(),
                'heroCameraModel' => config('media.hero_camera_model'),
                'images' => array_filter(config('media.images', [])),
            ],
        ];
    }
}
