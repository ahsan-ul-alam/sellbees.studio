<?php

use App\Models\Project;
use App\Models\User;
use App\Support\SiteContent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

/**
 * Save the site settings with the given fields changed.
 *
 * @param  array<string, mixed>  $changes
 */
function saveSiteSettings(array $changes): void
{
    $content = app(SiteContent::class);
    $content->save(SiteContent::SETTINGS_KEY, [...$content->settings(), ...$changes]);
    app()->forgetScopedInstances();
}

test('pages link the Sellbees favicon set by default', function () {
    $html = $this->get(route('home'))->assertOk()->getContent();

    expect($html)
        ->toContain('<link rel="icon" href="/favicon.ico" sizes="48x48">')
        ->toContain('<link rel="icon" href="'.url('/favicon-96x96.png').'" type="image/png" sizes="96x96">')
        ->toContain('<link rel="apple-touch-icon" href="'.url('/apple-touch-icon.png').'">')
        ->toContain('<link rel="manifest" href="'.route('seo.manifest').'">');

    foreach (['favicon.ico', 'favicon-96x96.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'] as $file) {
        expect(filesize(public_path($file)))->toBeGreaterThan(0, $file);
    }
});

test('a favicon chosen in the site settings replaces the default', function () {
    saveSiteSettings(['favicon' => 'https://i.ibb.co/abc/icon.png']);

    $icons = app(SiteContent::class)->icons();

    expect($icons)->toBe([
        'icon' => 'https://i.ibb.co/abc/icon.png',
        'iconType' => 'image/png',
        'appleTouch' => 'https://i.ibb.co/abc/icon.png',
        'isCustom' => true,
    ]);

    $this->get(route('home'))
        ->assertSee('<link rel="icon" href="'.$icons['icon'].'"', false)
        ->assertDontSee('/favicon.ico', false);
});

test('search and social metadata come from the site settings', function () {
    saveSiteSettings([
        'seo_title' => 'Video Production Studio in Dhaka | Sellbees',
        'seo_description' => 'Commercials, brand films and product videos made start to finish.',
        'share_image' => 'https://i.ibb.co/xyz/share.jpg',
        'twitter_handle' => 'sellbeesstudio',
        'google_verification' => 'abcDEF123_-verification',
    ]);

    $this->get(route('home'))
        ->assertOk()
        ->assertSee('>Video Production Studio in Dhaka | Sellbees</title>', false)
        ->assertSee('<meta property="og:title" content="Video Production Studio in Dhaka | Sellbees">', false)
        ->assertSee('<meta property="og:description" content="Commercials, brand films and product videos made start to finish.">', false)
        ->assertSee('<meta property="og:image" content="https://i.ibb.co/xyz/share.jpg">', false)
        ->assertSee('<meta name="twitter:image" content="https://i.ibb.co/xyz/share.jpg">', false)
        ->assertSee('<meta name="twitter:site" content="@sellbeesstudio">', false)
        ->assertSee('<meta name="google-site-verification" content="abcDEF123_-verification">', false)
        ->assertSee('<link rel="canonical"', false)
        ->assertInertia(fn (Assert $page) => $page
            ->where('studio.seoTitle', 'Video Production Studio in Dhaka | Sellbees')
            ->where('studio.seoDescription', 'Commercials, brand films and product videos made start to finish.'));
});

test('empty search fields fall back to the studio name, tagline and description', function () {
    $settings = app(SiteContent::class)->settings();
    $seo = app(SiteContent::class)->seo();

    expect($seo['title'])->toBe("{$settings['name']} — {$settings['tagline']}")
        ->and($seo['description'])->toBe($settings['description'])
        ->and($seo['image'])->toStartWith('http')
        ->and($seo['twitterHandle'])->toBeNull()
        ->and($seo['indexable'])->toBeTrue();
});

test('case study pages share the project title, summary and key frame', function () {
    $project = Project::factory()->create(['title' => 'The Long Road', 'category' => 'Brand Films', 'summary' => 'A road-trip film for a coffee brand.']);

    $this->get(route('projects.show', $project->slug))
        ->assertOk()
        ->assertSee('<meta property="og:type" content="article">', false)
        ->assertSee('<meta property="og:title" content="The Long Road — Brand Films | ', false)
        ->assertSee('<meta property="og:description" content="A road-trip film for a coffee brand.">', false)
        ->assertSee('<meta property="og:image" content="'.$project->image.'">', false);
});

test('the site settings validate the new search fields', function () {
    $this->actingAs(User::factory()->create());

    $content = app(SiteContent::class)->settings();

    $this->put(route('admin.sections.update', 'site'), ['content' => [
        ...$content,
        'seo_title' => str_repeat('a', 71),
        'twitter_handle' => 'not a handle!',
        'google_verification' => '<meta name="x">',
        'favicon' => 'javascript:alert(1)',
    ]])->assertSessionHasErrors(['content.seo_title', 'content.twitter_handle', 'content.google_verification', 'content.favicon']);

    $this->put(route('admin.sections.update', 'site'), ['content' => [
        ...$content,
        'seo_title' => 'Sellbees Studio',
        'twitter_handle' => '@sellbees',
        'favicon' => '/icon-512.png',
    ]])->assertSessionHasNoErrors();

    app()->forgetScopedInstances();

    expect(app(SiteContent::class)->icons()['icon'])->toBe(url('/icon-512.png'));
});

test('robots.txt points to the sitemap and keeps the admin out', function () {
    $this->get('/robots.txt')
        ->assertOk()
        ->assertHeader('Content-Type', 'text/plain; charset=UTF-8')
        ->assertSee('Disallow: /admin')
        ->assertSee('Sitemap: '.route('seo.sitemap'));
});

test('the sitemap lists the home page and published projects only', function () {
    $published = Project::factory()->create();
    $hidden = Project::factory()->hidden()->create();

    $response = $this->get('/sitemap.xml')->assertOk()->assertHeader('Content-Type', 'application/xml; charset=UTF-8');

    expect($response->getContent())
        ->toContain('<loc>'.route('home').'</loc>')
        ->toContain('<loc>'.route('projects.show', $published->slug).'</loc>')
        ->not->toContain($hidden->slug);
});

test('hiding the site from search engines blocks indexing everywhere', function () {
    saveSiteSettings(['indexable' => false]);

    $this->get('/robots.txt')->assertSee('Disallow: /')->assertDontSee('Sitemap:');
    $this->get('/sitemap.xml')->assertNotFound();
    $this->get(route('home'))
        ->assertSee('<meta name="robots" content="noindex, nofollow">', false)
        ->assertDontSee('<link rel="canonical"', false);
});

test('the web app manifest uses the studio name and icons', function () {
    $this->get('/site.webmanifest')
        ->assertOk()
        ->assertHeader('Content-Type', 'application/manifest+json')
        ->assertJsonPath('name', app(SiteContent::class)->settings()['name'])
        ->assertJsonPath('icons.1.src', '/icon-512.png')
        ->assertJsonPath('theme_color', '#0a0a0a');
});

test('admin pages are never indexed and carry no public metadata extras', function () {
    saveSiteSettings(['google_verification' => 'abcDEF123_-verification']);
    $this->actingAs(User::factory()->create());

    $this->get(route('admin.dashboard'))
        ->assertOk()
        ->assertDontSee('<link rel="canonical"', false)
        ->assertDontSee('google-site-verification', false)
        ->assertDontSee('application/ld+json', false);
});
