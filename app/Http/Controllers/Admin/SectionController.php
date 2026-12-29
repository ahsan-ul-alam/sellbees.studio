<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateSectionLayoutRequest;
use App\Http\Requests\Admin\UpdateSiteSectionRequest;
use App\Support\SiteContent;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class SectionController extends Controller
{
    /**
     * List every section with its visibility and position.
     */
    public function index(SiteContent $content): Response
    {
        $settings = $content->section(SiteContent::SETTINGS_KEY);

        return Inertia::render('Admin/Sections/Index', [
            'settings' => [
                'key' => $settings['key'],
                'label' => $settings['label'],
                'description' => $settings['description'],
            ],
            'sections' => array_map(fn (array $section): array => [
                'key' => $section['key'],
                'label' => $section['label'],
                'description' => $section['description'],
                'anchor' => $section['anchor'],
                'enabled' => $section['enabled'],
                'navLabel' => $section['content']['nav_label'] ?? null,
            ], $content->sections()),
        ]);
    }

    /**
     * Save the page order and which sections are switched on.
     */
    public function updateLayout(UpdateSectionLayoutRequest $request, SiteContent $content): RedirectResponse
    {
        $content->updateLayout($request->validated('order'), $request->validated('enabled', []));

        return Inertia::flash('success', 'Page layout saved.')->back();
    }

    /**
     * Show the editor for one section, or for the site settings.
     */
    public function edit(SiteContent $content, string $key): Response
    {
        $section = $content->section($key);

        return Inertia::render('Admin/Sections/Edit', [
            'section' => [
                'key' => $section['key'],
                'label' => $section['label'],
                'description' => $section['description'],
                'anchor' => $section['anchor'],
                'locked' => $section['locked'],
                'enabled' => $section['enabled'],
                'manage' => $content->definition($key)['manage'] ?? null,
            ],
            'fields' => $content->formFields($key),
            'content' => $section['content'],
        ]);
    }

    /**
     * Save a section's content.
     */
    public function update(UpdateSiteSectionRequest $request, SiteContent $content, string $key): RedirectResponse
    {
        $content->save($key, $request->validated('content', []));

        return Inertia::flash('success', 'Changes saved — they are live on the website.')->back();
    }

    /**
     * Restore a section's content to the defaults.
     */
    public function reset(SiteContent $content, string $key): RedirectResponse
    {
        $content->reset($key);

        Inertia::flash('success', 'Section restored to its default content.');

        return redirect()->route('admin.sections.edit', $key);
    }
}
