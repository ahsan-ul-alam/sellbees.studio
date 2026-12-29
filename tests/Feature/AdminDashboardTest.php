<?php

use App\Enums\InquiryStatus;
use App\Models\ProjectInquiry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->actingAs(User::factory()->create());
});

test('signing in lands on the dashboard', function () {
    auth()->logout();
    $user = User::factory()->create(['password' => 'correct-horse-battery']);

    $this->post(route('admin.login.store'), ['email' => $user->email, 'password' => 'correct-horse-battery'])
        ->assertRedirect(route('admin.dashboard'));
});

test('the dashboard works before any inquiries arrive', function () {
    $this->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('stats.total', 0)
            ->where('stats.winRate', null)
            ->has('trend', 30)
            ->where('trend.29.date', today()->toDateString())
            ->where('trend.29.count', 0)
            ->has('pipeline', count(InquiryStatus::cases()))
            ->has('services', 0)
            ->has('recent', 0)
        );
});

test('the dashboard summarises inquiries', function () {
    $this->travelTo(now()->setTime(12, 0));

    ProjectInquiry::factory()->count(2)->create(['service' => 'commercial']);
    ProjectInquiry::factory()->create(['service' => 'brand', 'status' => InquiryStatus::Won, 'read_at' => now(), 'created_at' => now()->subDays(3)]);
    ProjectInquiry::factory()->create(['service' => 'brand', 'status' => InquiryStatus::Closed, 'read_at' => now(), 'created_at' => now()->subDays(9)]);
    ProjectInquiry::factory()->create(['service' => 'brand', 'created_at' => now()->subDays(45)]);

    $this->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.total', 5)
            ->where('stats.unread', 3)
            ->where('stats.thisWeek', 3)
            ->where('stats.previousWeek', 1)
            ->where('stats.won', 1)
            ->where('stats.winRate', 50)
            ->where('trend.29.count', 2)
            ->where('trend.26.count', 1)
            ->where('pipeline.0.value', 'new')
            ->where('pipeline.0.count', 3)
            ->where('services.0.label', 'Brand & Promotional Video')
            ->where('services.0.count', 3)
            ->where('services.1.label', 'Commercial Film Production')
            ->has('recent', 5)
            ->where('website.total', count(config('sections')) - 1)
        );
});

test('guests are sent to the sign-in page', function () {
    auth()->logout();

    $this->get(route('admin.dashboard'))->assertRedirect(route('admin.login'));
});
