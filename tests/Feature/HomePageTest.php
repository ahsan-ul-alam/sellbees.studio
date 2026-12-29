<?php

use App\Models\SiteSection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('the home page renders every section with its default content', function () {
    $sectionKeys = array_values(array_diff(array_keys(config('sections')), ['site']));

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Home')
            ->has('sections', count($sectionKeys))
            ->where('sections.0.key', 'hero')
            ->where('sections.0.content.headline', config('sections.hero.fields.headline.default'))
            ->where('sections.4.key', 'featured_productions')
            ->has('sections.4.content.projects', count(config('projects.samples')))
            ->where('inquiryOptions.services.commercial', 'Commercial Film Production')
            ->where('studio.name', config('sections.site.fields.name.default'))
            ->where('studio.contact.email', config('sections.site.fields.email.default'))
            ->where('studio.navigation.0', ['label' => 'Home', 'href' => '#top'])
        );
});

test('the home page includes seo metadata', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertSee('<meta name="description"', false)
        ->assertSee('property="og:title"', false)
        ->assertSee('application/ld+json', false);
});

test('the showreel youtube link saved in the admin panel is passed to the page', function () {
    SiteSection::factory()->create([
        'key' => 'hero',
        'position' => 0,
        'content' => ['showreel_url' => 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'],
    ]);

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('sections.0.content.showreel_url', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ')
            ->where('sections.0.content.headline', config('sections.hero.fields.headline.default'))
        );
});

test('only hosted images are shared with the page', function () {
    config([
        'media.cloudinary_cloud_name' => 'demo-cloud',
        'media.images.hero-studio-shoot' => 'https://res.cloudinary.com/demo-cloud/image/upload/v1/studio/hero.jpg',
        'media.images.portrait-01' => 'https://i.ibb.co/AbC123/portrait.jpg',
        'media.images.service-commercial' => null,
    ]);

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('media.cloudinaryCloudName', 'demo-cloud')
            ->where('media.images.hero-studio-shoot', 'https://res.cloudinary.com/demo-cloud/image/upload/v1/studio/hero.jpg')
            ->where('media.images.portrait-01', 'https://i.ibb.co/AbC123/portrait.jpg')
            ->missing('media.images.service-commercial')
        );
});

test('a custom hero camera model is shared with the page', function () {
    config(['media.hero_camera_model' => '/models/camera.glb']);

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page) => $page->where('media.heroCameraModel', '/models/camera.glb'));
});

test('a hosted hero image is used for social previews', function () {
    config(['media.images.hero-studio-shoot' => 'https://i.ibb.co/AbC123/hero.jpg']);

    $this->get(route('home'))
        ->assertSee('<meta property="og:image" content="https://i.ibb.co/AbC123/hero.jpg">', false);
});

test('the showreel image chosen in the admin panel is used for social previews', function () {
    SiteSection::factory()->create(['key' => 'hero', 'content' => ['reel_image' => 'https://i.ibb.co/XyZ789/reel.jpg']]);

    $this->get(route('home'))
        ->assertSee('<meta property="og:image" content="https://i.ibb.co/XyZ789/reel.jpg">', false);
});
