<?php

use App\Models\Project;
use App\Models\ProjectRedirect;
use App\Models\SiteSection;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

/**
 * @return array<string, mixed>
 */
function renamedProjectInput(Project $project, string $slug): array
{
    return ['content' => [...$project->toFormArray(), 'slug' => $slug]];
}

function sampleProject(string $slug = 'the-long-road'): Project
{
    return Project::query()->where('slug', $slug)->firstOrFail();
}

test('renaming a project in the admin keeps the old address as a permanent redirect', function () {
    $this->actingAs(User::factory()->create());
    $project = sampleProject();

    $this->put(route('admin.projects.update', $project), renamedProjectInput($project, 'the-longest-road'))
        ->assertRedirect(route('admin.projects.edit', $project))
        ->assertInertiaFlash('success', 'Project saved. The old address /work/the-long-road now redirects to /work/the-longest-road.');

    $this->get('/work/the-long-road')
        ->assertStatus(301)
        ->assertRedirect(route('projects.show', 'the-longest-road'));

    $this->get('/work/the-longest-road')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('project.slug', 'the-longest-road'));
});

test('every earlier address redirects straight to the current one', function () {
    $project = sampleProject();

    $project->update(['slug' => 'second-name']);
    $project->update(['slug' => 'third-name']);

    $this->get('/work/the-long-road')->assertStatus(301)->assertRedirect(route('projects.show', 'third-name'));
    $this->get('/work/second-name')->assertStatus(301)->assertRedirect(route('projects.show', 'third-name'));
    expect($project->redirects()->pluck('slug')->sort()->values()->all())->toBe(['second-name', 'the-long-road']);
});

test('going back to an old address removes its redirect', function () {
    $project = sampleProject();

    $project->update(['slug' => 'new-name']);
    $project->update(['slug' => 'the-long-road']);

    $this->get('/work/the-long-road')->assertOk();
    $this->get('/work/new-name')->assertStatus(301)->assertRedirect(route('projects.show', 'the-long-road'));
    expect(ProjectRedirect::query()->where('slug', 'the-long-road')->exists())->toBeFalse();
});

test('a new project can take over an old address', function () {
    sampleProject()->update(['slug' => 'renamed-road']);

    Project::factory()->create(['slug' => 'the-long-road', 'title' => 'A Different Film', 'position' => 9]);

    $this->get('/work/the-long-road')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('project.title', 'A Different Film'));
    expect(ProjectRedirect::query()->where('slug', 'the-long-road')->exists())->toBeFalse();
});

test('saving without changing the address adds no redirect', function () {
    $this->actingAs(User::factory()->create());
    $project = sampleProject();

    $this->put(route('admin.projects.update', $project), renamedProjectInput($project, 'the-long-road'))
        ->assertInertiaFlash('success', 'Project saved — changes are live on the website.');

    expect(ProjectRedirect::count())->toBe(0);
});

test('addresses in the wrong letter case redirect to the lowercase one', function () {
    $this->get('/work/The-Long-Road')
        ->assertStatus(301)
        ->assertRedirect(route('projects.show', 'the-long-road'));
});

test('old addresses of hidden or deleted projects are not found', function () {
    $hidden = sampleProject('after-hours');
    $hidden->update(['slug' => 'after-dark']);
    $hidden->update(['is_published' => false]);

    $this->get('/work/after-hours')->assertNotFound();

    $deleted = sampleProject();
    $deleted->update(['slug' => 'gone-road']);
    $deleted->delete();

    $this->get('/work/the-long-road')->assertNotFound();
    expect(ProjectRedirect::query()->where('slug', 'the-long-road')->exists())->toBeFalse();
});

test('old addresses are not found while featured productions is switched off', function () {
    sampleProject()->update(['slug' => 'renamed-road']);
    SiteSection::factory()->disabled()->create(['key' => 'featured_productions']);

    $this->get('/work/the-long-road')->assertNotFound();
});

test('the edit form lists the old addresses and one can be removed', function () {
    $this->actingAs(User::factory()->create());
    $project = sampleProject();
    $project->update(['slug' => 'renamed-road']);
    $redirect = $project->redirects()->sole();

    $this->get(route('admin.projects.edit', $project))
        ->assertInertia(fn (Assert $page) => $page
            ->where('project.redirects.0.slug', 'the-long-road')
            ->where('project.redirects.0.id', $redirect->id)
        );

    $this->delete(route('admin.projects.redirects.destroy', [$project, $redirect]))
        ->assertRedirect()
        ->assertInertiaFlash('success', '/work/the-long-road no longer redirects here.');

    $this->assertModelMissing($redirect);
    $this->get('/work/the-long-road')->assertNotFound();
});

test('a redirect can only be removed through its own project', function () {
    $this->actingAs(User::factory()->create());
    $project = sampleProject();
    $project->update(['slug' => 'renamed-road']);
    $redirect = $project->redirects()->sole();

    $this->delete(route('admin.projects.redirects.destroy', [sampleProject('after-hours'), $redirect]))->assertNotFound();

    $this->assertModelExists($redirect);
});

test('guests cannot remove redirects', function () {
    $project = sampleProject();
    $project->update(['slug' => 'renamed-road']);
    $redirect = $project->redirects()->sole();

    $this->delete(route('admin.projects.redirects.destroy', [$project, $redirect]))->assertRedirect(route('admin.login'));

    $this->assertModelExists($redirect);
});
