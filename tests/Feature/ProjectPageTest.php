<?php

use App\Models\Project;
use App\Models\SiteSection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

/**
 * @return list<array<string, mixed>>
 */
function defaultProjects(): array
{
    return config('projects.samples');
}

test('a featured project page renders with the next project', function () {
    [$first, $second] = defaultProjects();

    $this->get(route('projects.show', $first['slug']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Projects/Show')
            ->where('project.slug', $first['slug'])
            ->where('project.title', $first['title'])
            ->where('nextProject.slug', $second['slug'])
            ->where('finalCta.button_label', config('sections.final_cta.fields.button_label.default'))
        );
});

test('a project youtube video saved in the admin panel is passed to its page', function () {
    $slug = defaultProjects()[0]['slug'];
    Project::query()->where('slug', $slug)->update(['video' => 'https://www.youtube.com/watch?v=aqz-KE-bpKQ']);

    $this->get(route('projects.show', $slug))
        ->assertInertia(fn (Assert $page) => $page->where('project.video', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'));
});

test('the last project links back to the first', function () {
    $projects = defaultProjects();
    $last = end($projects);

    $this->get(route('projects.show', $last['slug']))
        ->assertInertia(fn (Assert $page) => $page->where('nextProject.slug', $projects[0]['slug']));
});

test('an unknown project returns the not found error page', function () {
    $this->get('/work/does-not-exist')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Error')
            ->where('status', 404)
        );
});

test('project pages are not found while featured productions is switched off', function () {
    SiteSection::factory()->disabled()->create(['key' => 'featured_productions']);

    $this->get(route('projects.show', defaultProjects()[0]['slug']))->assertNotFound();
});

test('the closing call to action is left out when it is switched off', function () {
    SiteSection::factory()->disabled()->create(['key' => 'final_cta']);

    $this->get(route('projects.show', defaultProjects()[0]['slug']))
        ->assertInertia(fn (Assert $page) => $page->where('finalCta', null));
});
