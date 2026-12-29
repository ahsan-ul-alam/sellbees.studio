<?php

namespace App\Http\Controllers;

use App\Models\ProjectRedirect;
use App\Support\SiteContent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    /**
     * Display a featured production's case study page. An old address of a
     * renamed project, or an address in the wrong letter case, permanently
     * redirects to the project's current address.
     */
    public function show(SiteContent $content, string $slug): Response|RedirectResponse
    {
        $projects = collect($content->projects());

        $project = $projects->firstWhere('slug', $slug);

        if ($project === null) {
            $currentSlug = $this->currentSlug($projects, $slug);

            abort_if($currentSlug === null, 404);

            return redirect()->route('projects.show', $currentSlug, 301);
        }

        $currentIndex = $projects->search(fn (array $item): bool => $item['slug'] === $slug);
        $nextProject = $projects->get(($currentIndex + 1) % $projects->count());

        return Inertia::render('Projects/Show', [
            'project' => $project,
            'nextProject' => $nextProject,
            'finalCta' => $content->isEnabled('final_cta') ? $content->content('final_cta') : null,
        ]);
    }

    /**
     * Where an address that is not a live project's now lives, if anywhere on
     * the website. Hidden projects are left out so their old addresses stay
     * "not found" too.
     *
     * @param  Collection<int, array<string, mixed>>  $projects
     */
    private function currentSlug(Collection $projects, string $slug): ?string
    {
        $slug = mb_strtolower($slug);

        if ($projects->contains('slug', $slug)) {
            return $slug;
        }

        $currentSlug = ProjectRedirect::query()
            ->where('slug', $slug)
            ->with('project:id,slug')
            ->first()
            ?->project
            ?->slug;

        return $currentSlug !== null && $projects->contains('slug', $currentSlug) ? $currentSlug : null;
    }
}
