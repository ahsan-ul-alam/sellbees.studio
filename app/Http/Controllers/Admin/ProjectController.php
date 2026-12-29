<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReorderProjectsRequest;
use App\Http\Requests\Admin\SaveProjectRequest;
use App\Models\Project;
use App\Models\ProjectRedirect;
use App\Support\SiteContent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    /**
     * Every project in website order, with whether the section is on.
     */
    public function index(SiteContent $content): Response
    {
        return Inertia::render('Admin/Projects/Index', [
            'projects' => Project::query()->ordered()->get()->map(fn (Project $project): array => [
                'id' => $project->id,
                'slug' => $project->slug,
                'title' => $project->title,
                'category' => $project->category,
                'year' => $project->year,
                'image' => $project->image,
                'hasVideo' => filled($project->video),
                'isPublished' => $project->is_published,
                'updatedAt' => $project->updated_at?->toIso8601String(),
            ]),
            'sectionEnabled' => $content->isEnabled('featured_productions'),
        ]);
    }

    public function create(SiteContent $content): Response
    {
        return $this->form($content, null, array_map(fn (array $field): mixed => match ($field['type']) {
            'tags', 'images' => [],
            'toggle' => true,
            default => '',
        }, config('projects.fields')));
    }

    /**
     * Add a project at the end of the list.
     */
    public function store(SaveProjectRequest $request): RedirectResponse
    {
        $project = Project::create([
            ...$request->projectData(),
            'position' => (int) Project::query()->max('position') + 1,
        ]);

        Inertia::flash('success', "\"{$project->title}\" added.");

        return redirect()->route('admin.projects.edit', $project);
    }

    public function edit(SiteContent $content, Project $project): Response
    {
        return $this->form($content, $project, $project->toFormArray());
    }

    /**
     * Save a project. When its address changes, the old one keeps working as a
     * permanent redirect (see Project::booted()).
     */
    public function update(SaveProjectRequest $request, Project $project): RedirectResponse
    {
        $previousSlug = $project->slug;

        DB::transaction(fn () => $project->update($request->projectData()));

        Inertia::flash('success', $project->slug === $previousSlug
            ? 'Project saved — changes are live on the website.'
            : "Project saved. The old address /work/{$previousSlug} now redirects to /work/{$project->slug}.");

        return redirect()->route('admin.projects.edit', $project);
    }

    /**
     * Stop an old address redirecting: it becomes "not found".
     */
    public function destroyRedirect(Project $project, ProjectRedirect $redirect): RedirectResponse
    {
        $redirect->delete();

        return Inertia::flash('success', "/work/{$redirect->slug} no longer redirects here.")->back();
    }

    /**
     * Show or hide a project on the website.
     */
    public function togglePublished(Project $project): RedirectResponse
    {
        $project->update(['is_published' => ! $project->is_published]);

        return Inertia::flash('success', $project->is_published ? "\"{$project->title}\" is now on the website." : "\"{$project->title}\" is now hidden.")->back();
    }

    /**
     * Save the order the projects appear in on the website.
     */
    public function reorder(ReorderProjectsRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request): void {
            foreach ($request->validated('order') as $position => $id) {
                Project::query()->whereKey($id)->update(['position' => $position]);
            }
        });

        return Inertia::flash('success', 'Project order saved.')->back();
    }

    public function destroy(Project $project): RedirectResponse
    {
        $project->delete();

        Inertia::flash('success', "\"{$project->title}\" deleted.");

        return redirect()->route('admin.projects.index');
    }

    /**
     * @param  array<string, mixed>  $values
     */
    private function form(SiteContent $content, ?Project $project, array $values): Response
    {
        return Inertia::render('Admin/Projects/Form', [
            'project' => $project === null ? null : [
                'id' => $project->id,
                'slug' => $project->slug,
                'title' => $project->title,
                'isPublished' => $project->is_published,
                'redirects' => $project->redirects()->orderBy('slug')->get(['id', 'slug'])->toArray(),
            ],
            'fields' => $content->stripDefaults(config('projects.fields')),
            'content' => $values,
            'sectionEnabled' => $content->isEnabled('featured_productions'),
        ]);
    }
}
