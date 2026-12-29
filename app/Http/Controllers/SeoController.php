<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Support\Appearance;
use App\Support\SiteContent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

/**
 * Files search engines and browsers ask for: robots.txt, sitemap.xml and
 * the web app manifest, built from the site settings.
 */
class SeoController extends Controller
{
    public function robots(SiteContent $content): Response
    {
        $lines = ['User-agent: *'];

        if ($content->seo()['indexable']) {
            $lines[] = 'Disallow: /admin';
            $lines[] = '';
            $lines[] = 'Sitemap: '.route('seo.sitemap');
        } else {
            $lines[] = 'Disallow: /';
        }

        return response(implode("\n", $lines)."\n", 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }

    public function sitemap(SiteContent $content): Response
    {
        abort_unless($content->seo()['indexable'], 404);

        $urls = [['loc' => route('home'), 'lastmod' => null]];

        if ($content->isEnabled('featured_productions')) {
            Project::query()->published()->ordered()->get(['slug', 'updated_at'])->each(function (Project $project) use (&$urls): void {
                $urls[] = ['loc' => route('projects.show', $project->slug), 'lastmod' => $project->updated_at?->toAtomString()];
            });
        }

        $entries = collect($urls)->map(fn (array $url): string => '<url><loc>'.e($url['loc']).'</loc>'
            .($url['lastmod'] ? '<lastmod>'.e($url['lastmod']).'</lastmod>' : '')
            .'</url>')->implode('');

        return response(
            '<?xml version="1.0" encoding="UTF-8"?>'
            .'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'.$entries.'</urlset>',
            200,
            ['Content-Type' => 'application/xml; charset=UTF-8'],
        );
    }

    public function manifest(SiteContent $content, Appearance $appearance): JsonResponse
    {
        $seo = $content->seo();

        return response()->json([
            'name' => $seo['siteName'],
            'short_name' => $seo['siteName'],
            'description' => $seo['description'],
            'start_url' => '/',
            'display' => 'browser',
            'background_color' => $appearance->themeColor(),
            'theme_color' => $appearance->themeColor(),
            'icons' => [
                ['src' => '/icon-192.png', 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'any maskable'],
                ['src' => '/icon-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any maskable'],
            ],
        ], 200, ['Content-Type' => 'application/manifest+json'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }
}
