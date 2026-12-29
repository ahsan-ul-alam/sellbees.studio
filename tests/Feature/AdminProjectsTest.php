<?php

use App\Models\Project;
use App\Models\SiteSection;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->actingAs(User::factory()->create());
});

/**
 * @return array<string, mixed>
 */
function projectInput(array $overrides = []): array
{
    return [
        'title' => 'Night Market',
        'slug' => 'night-market',
        'category' => 'Documentary',
        'client' => 'Sample client',
        'year' => '2026',
        'duration' => '4:00 film',
        'image' => 'https://i.ibb.co/abc123/night-market.jpg',
        'video' => 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        'summary' => 'A short documentary about a city market after dark.',
        'description' => 'The brief, the idea and the result.',
        'services' => ['Documentary', 'Color Grading'],
        'gallery' => [],
        'is_published' => true,
        ...$overrides,
    ];
}

test('a fresh install starts with the sample projects', function () {
    expect(Project::query()->ordered()->pluck('slug')->all())
        ->toBe(array_column(config('projects.samples'), 'slug'));
});

test('guests cannot reach the projects area', function () {
    auth()->logout();

    $this->get(route('admin.projects.index'))->assertRedirect(route('admin.login'));
    $this->post(route('admin.projects.store'), ['content' => projectInput()])->assertRedirect(route('admin.login'));

    expect(Project::query()->where('slug', 'night-market')->exists())->toBeFalse();
});

test('the projects area lists every project in website order, hidden ones included', function () {
    Project::factory()->hidden()->create(['title' => 'Hidden Cut', 'position' => 10]);

    $this->get(route('admin.projects.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Projects/Index')
            ->has('projects', 4)
            ->where('projects.0.slug', 'the-long-road')
            ->where('projects.3.title', 'Hidden Cut')
            ->where('projects.3.isPublished', false)
            ->where('sectionEnabled', true)
        );
});

test('a project is added to the end of the list and shown on the website', function () {
    $this->post(route('admin.projects.store'), ['content' => projectInput(['slug' => 'Night-Market'])])
        ->assertRedirect(route('admin.projects.edit', Project::query()->where('slug', 'night-market')->firstOrFail()))
        ->assertInertiaFlash('success', '"Night Market" added.');

    $project = Project::query()->where('slug', 'night-market')->firstOrFail();

    expect($project->position)->toBe(3)
        ->and($project->services)->toBe(['Documentary', 'Color Grading'])
        ->and($project->is_published)->toBeTrue();

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('sections.4.content.projects', 4)
            ->where('sections.4.content.projects.3.slug', 'night-market')
        );

    $this->get(route('projects.show', 'night-market'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('project.video', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'));
});

test('a project needs a title and a unique, url-safe address', function () {
    $this->post(route('admin.projects.store'), ['content' => projectInput(['title' => '', 'slug' => 'the-long-road'])])
        ->assertSessionHasErrors(['content.title', 'content.slug']);

    $this->post(route('admin.projects.store'), ['content' => projectInput(['slug' => 'night market!'])])
        ->assertSessionHasErrors(['content.slug']);

    expect(Project::query()->count())->toBe(3);
});

test('a project video must be a youtube link and images must be accepted sources', function () {
    $this->post(route('admin.projects.store'), ['content' => projectInput([
        'video' => 'https://example.com/video',
        'image' => 'javascript:alert(1)',
    ])])->assertSessionHasErrors(['content.video', 'content.image']);

    expect(Project::query()->count())->toBe(3);
});

test('the edit form loads a project and saving keeps its own address', function () {
    $project = Project::factory()->create(['slug' => 'harbour-lights', 'title' => 'Harbour Lights']);

    $this->get(route('admin.projects.edit', $project))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Projects/Form')
            ->where('project.id', $project->id)
            ->where('content.slug', 'harbour-lights')
            ->has('fields.title')
            ->missing('fields.title.default')
        );

    $this->put(route('admin.projects.update', $project), ['content' => projectInput(['slug' => 'harbour-lights', 'title' => 'Harbour Lights II'])])
        ->assertRedirect(route('admin.projects.edit', $project))
        ->assertInertiaFlash('success');

    expect($project->refresh()->title)->toBe('Harbour Lights II');
});

test('a hidden project is left off the website and its page is not found', function () {
    $project = Project::query()->where('slug', 'after-hours')->firstOrFail();

    $this->patch(route('admin.projects.visibility', $project))->assertRedirect();

    expect($project->refresh()->is_published)->toBeFalse();

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page->has('sections.4.content.projects', 2));

    $this->get(route('projects.show', 'after-hours'))->assertNotFound();

    $this->patch(route('admin.projects.visibility', $project));

    expect($project->refresh()->is_published)->toBeTrue();
});

test('projects can be reordered', function () {
    $ids = Project::query()->ordered()->pluck('id')->all();

    $this->patch(route('admin.projects.reorder'), ['order' => array_reverse($ids)])
        ->assertRedirect()
        ->assertInertiaFlash('success', 'Project order saved.');

    expect(Project::query()->ordered()->pluck('id')->all())->toBe(array_reverse($ids));

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page->where('sections.4.content.projects.0.slug', 'form-in-motion'));
});

test('reordering rejects unknown or repeated projects', function () {
    $ids = Project::query()->ordered()->pluck('id')->all();

    $this->patch(route('admin.projects.reorder'), ['order' => [$ids[0], $ids[0]]])
        ->assertSessionHasErrors('order.0');

    $this->patch(route('admin.projects.reorder'), ['order' => [999999]])
        ->assertSessionHasErrors('order.0');

    expect(Project::query()->ordered()->pluck('id')->all())->toBe($ids);
});

test('a project can be deleted', function () {
    $project = Project::query()->where('slug', 'the-long-road')->firstOrFail();

    $this->delete(route('admin.projects.destroy', $project))
        ->assertRedirect(route('admin.projects.index'));

    $this->assertModelMissing($project);
    $this->get(route('projects.show', 'the-long-road'))->assertNotFound();
});

test('the projects area warns when the section is switched off', function () {
    SiteSection::factory()->disabled()->create(['key' => 'featured_productions']);

    $this->get(route('admin.projects.index'))
        ->assertInertia(fn (Assert $page) => $page->where('sectionEnabled', false));
});
