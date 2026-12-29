<?php

use App\Models\SiteSection;
use App\Models\User;
use App\Support\SiteContent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->actingAs(User::factory()->create());
});

/**
 * The current content of a section, ready to be edited and sent back.
 *
 * @return array<string, mixed>
 */
function sectionContent(string $key): array
{
    return app(SiteContent::class)->content($key);
}

/**
 * @return list<string>
 */
function pageSectionKeys(): array
{
    return array_values(array_diff(array_keys(config('sections')), [SiteContent::SETTINGS_KEY]));
}

test('the section list shows every page section in order', function () {
    $this->get(route('admin.sections.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Sections/Index')
            ->where('settings.key', 'site')
            ->has('sections', count(pageSectionKeys()))
            ->where('sections.0.key', 'hero')
            ->where('sections.0.enabled', true)
        );
});

test('the editor receives the fields and the current content of a section', function () {
    $this->get(route('admin.sections.edit', 'faq'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Sections/Edit')
            ->where('section.key', 'faq')
            ->where('fields.items.type', 'list')
            ->where('fields.items.fields.question.type', 'text')
            ->missing('fields.title.default')
            ->where('content.title', config('sections.faq.fields.title.default'))
        );
});

test('saved content goes live on the home page', function () {
    $content = sectionContent('hero');
    $content['headline'] = 'Films that move people';
    $content['capabilities'] = ['Commercials', ' ', 'Music videos'];

    $this->put(route('admin.sections.update', 'hero'), ['content' => $content])
        ->assertRedirect()
        ->assertInertiaFlash('success', 'Changes saved — they are live on the website.');

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('sections.0.content.headline', 'Films that move people')
            ->where('sections.0.content.capabilities', ['Commercials', 'Music videos'])
        );
});

test('list items can be added, edited and removed', function () {
    $content = sectionContent('faq');
    $content['items'] = [['question' => 'Do you shoot weddings?', 'answer' => 'Yes, with a two-camera crew.']];

    $this->put(route('admin.sections.update', 'faq'), ['content' => $content])->assertSessionHasNoErrors();

    expect(sectionContent('faq')['items'])->toBe([['question' => 'Do you shoot weddings?', 'answer' => 'Yes, with a two-camera crew.']]);
});

test('fields that a section does not define are not stored', function () {
    $content = sectionContent('faq');
    $content['injected'] = '<script>alert(1)</script>';

    $this->put(route('admin.sections.update', 'faq'), ['content' => $content])->assertSessionHasNoErrors();

    expect(SiteSection::query()->where('key', 'faq')->sole()->content)->not->toHaveKey('injected');
});

test('images accept imgbb links, cloudinary links and cloudinary ids', function (string $image) {
    $content = sectionContent('final_cta');
    $content['background_image'] = $image;

    $this->put(route('admin.sections.update', 'final_cta'), ['content' => $content])->assertSessionHasNoErrors();

    expect(sectionContent('final_cta')['background_image'])->toBe($image);
})->with([
    'imgbb' => 'https://i.ibb.co/AbC123/projector.jpg',
    'cloudinary link' => 'https://res.cloudinary.com/demo/image/upload/v1/studio/projector.jpg',
    'cloudinary id' => 'cloudinary:studio/projector',
]);

test('invalid links, images and youtube videos are rejected', function () {
    $content = sectionContent('hero');
    $content['showreel_url'] = 'https://vimeo.com/123456';
    $content['reel_image'] = 'not an image';
    $content['primary_link'] = 'javascript:alert(1)';

    $this->from(route('admin.sections.edit', 'hero'))
        ->put(route('admin.sections.update', 'hero'), ['content' => $content])
        ->assertRedirect(route('admin.sections.edit', 'hero'))
        ->assertSessionHasErrors(['content.showreel_url', 'content.reel_image', 'content.primary_link']);

    expect(SiteSection::query()->where('key', 'hero')->exists())->toBeFalse();
});

test('errors inside list items point at the item that failed', function () {
    $content = sectionContent('contact');
    $content['services'][1]['key'] = $content['services'][0]['key'];
    $content['services'][2]['label'] = '';

    $this->put(route('admin.sections.update', 'contact'), ['content' => $content])
        ->assertSessionHasErrors(['content.services.1.key', 'content.services.2.label']);
});

test('the featured productions editor links to the projects area instead of listing projects', function () {
    $this->get(route('admin.sections.edit', 'featured_productions'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('section.manage.href', '/admin/projects')
            ->missing('fields.projects')
        );
});

test('the inquiry form needs at least one option of each kind', function () {
    $content = sectionContent('contact');
    $content['budgets'] = [];

    $this->put(route('admin.sections.update', 'contact'), ['content' => $content])
        ->assertSessionHasErrors('content.budgets');
});

test('inquiry form options follow the contact section', function () {
    $content = sectionContent('contact');
    $content['services'] = [['key' => 'music-video', 'label' => 'Music videos']];

    $this->put(route('admin.sections.update', 'contact'), ['content' => $content])->assertSessionHasNoErrors();

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page->where('inquiryOptions.services', ['music-video' => 'Music videos']));
});

test('switching a section off hides it and its menu link', function () {
    $order = pageSectionKeys();
    $enabled = array_values(array_diff($order, ['services']));

    $this->patch(route('admin.sections.layout'), ['order' => $order, 'enabled' => $enabled])
        ->assertRedirect()
        ->assertInertiaFlash('success', 'Page layout saved.');

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('sections', count($order) - 1)
            ->where('sections', fn ($sections) => ! collect($sections)->contains('key', 'services'))
            ->where('studio.navigation', fn ($links) => ! collect($links)->contains('href', '#services'))
            ->where('studio.services', [])
        );
});

test('sections can be reordered', function () {
    $order = pageSectionKeys();
    $order = ['faq', ...array_values(array_diff($order, ['faq']))];

    $this->patch(route('admin.sections.layout'), ['order' => $order, 'enabled' => $order])->assertSessionHasNoErrors();

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('sections.0.key', 'faq')
            ->where('sections.1.key', 'hero')
        );
});

test('the layout only accepts known sections', function () {
    $this->patch(route('admin.sections.layout'), ['order' => ['hero', 'unknown'], 'enabled' => ['hero']])
        ->assertSessionHasErrors('order.1');
});

test('resetting a section restores its defaults but keeps it switched off', function () {
    SiteSection::factory()->disabled()->create(['key' => 'faq', 'content' => ['title' => 'Custom title']]);

    $this->delete(route('admin.sections.reset', 'faq'))
        ->assertRedirect(route('admin.sections.edit', 'faq'))
        ->assertInertiaFlash('success', 'Section restored to its default content.');

    $section = app(SiteContent::class)->section('faq');

    expect($section['content']['title'])->toBe(config('sections.faq.fields.title.default'))
        ->and($section['enabled'])->toBeFalse();
});

test('site settings change the studio details on every page', function () {
    $content = sectionContent('site');
    $content['name'] = 'Northlight Films';
    $content['email'] = 'studio@northlight.test';
    $content['logo'] = 'https://i.ibb.co/AbC123/logo.png';

    $this->put(route('admin.sections.update', 'site'), ['content' => $content])->assertSessionHasNoErrors();

    $this->get(route('home'))
        ->assertSee('Northlight Films', false)
        ->assertInertia(fn (Assert $page) => $page
            ->where('studio.name', 'Northlight Films')
            ->where('studio.contact.email', 'studio@northlight.test')
            ->where('studio.logo', 'https://i.ibb.co/AbC123/logo.png')
        );
});

test('the logo can be a file in the public folder but not a path outside it', function (string $logo, bool $isValid) {
    $content = sectionContent('site');
    $content['logo'] = $logo;

    $response = $this->put(route('admin.sections.update', 'site'), ['content' => $content]);

    $isValid
        ? $response->assertSessionHasNoErrors()
        : $response->assertSessionHasErrors('content.logo');
})->with([
    'public file' => ['/logo-dark.png', true],
    'nested public file' => ['/images/brand/logo.svg', true],
    'parent directory' => ['/../.env', false],
    'protocol-relative link' => ['//evil.test/logo.png', false],
    'not an image' => ['/logo.php', false],
]);

test('fields added to the section definitions appear without clearing the cache', function () {
    expect(sectionContent('faq'))->not->toHaveKey('subtitle');

    config(['sections.faq.fields.subtitle' => ['type' => 'text', 'label' => 'Subtitle', 'default' => 'Ask away']]);
    app()->forgetScopedInstances();

    expect(sectionContent('faq')['subtitle'])->toBe('Ask away');
});

test('the studio name is required', function () {
    $content = sectionContent('site');
    $content['name'] = '';

    $this->put(route('admin.sections.update', 'site'), ['content' => $content])
        ->assertSessionHasErrors('content.name');
});

test('unknown sections are not found', function () {
    $this->get('/admin/sections/unknown')->assertNotFound();
});

test('guests cannot change the website', function () {
    auth()->logout();

    $this->put(route('admin.sections.update', 'hero'), ['content' => sectionContent('hero')])
        ->assertRedirect(route('admin.login'));
    $this->patch(route('admin.sections.layout'), ['order' => ['hero'], 'enabled' => []])
        ->assertRedirect(route('admin.login'));
    $this->delete(route('admin.sections.reset', 'hero'))
        ->assertRedirect(route('admin.login'));

    expect(SiteSection::query()->count())->toBe(0);
});
