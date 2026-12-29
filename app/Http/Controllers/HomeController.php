<?php

namespace App\Http\Controllers;

use App\Support\SiteContent;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    /**
     * Render the home page from the sections that are switched on, in order.
     * The "Featured productions" section gets the published projects.
     */
    public function __invoke(SiteContent $content): Response
    {
        return Inertia::render('Home', [
            'sections' => array_map(
                fn (array $section): array => [
                    'key' => $section['key'],
                    'anchor' => $section['anchor'],
                    'content' => $section['key'] === 'featured_productions'
                        ? [...$section['content'], 'projects' => $content->projects()]
                        : $section['content'],
                ],
                $content->enabledSections(),
            ),
            'inquiryOptions' => $content->inquiryOptions(),
        ]);
    }
}
