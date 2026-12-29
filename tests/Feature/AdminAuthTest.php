<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guests are sent to the login page', function () {
    $this->get(route('admin.dashboard'))->assertRedirect(route('admin.login'));
});

test('the login page renders', function () {
    $this->get(route('admin.login'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Login'));
});

test('an admin can sign in and is sent to the page they asked for', function () {
    $user = User::factory()->create(['password' => 'correct-horse-battery']);

    $this->get(route('admin.sections.edit', 'hero'));

    $this->post(route('admin.login.store'), ['email' => $user->email, 'password' => 'correct-horse-battery'])
        ->assertRedirect(route('admin.sections.edit', 'hero'));

    $this->assertAuthenticatedAs($user);
});

test('signing in with the wrong password fails', function () {
    $user = User::factory()->create(['password' => 'correct-horse-battery']);

    $this->from(route('admin.login'))
        ->post(route('admin.login.store'), ['email' => $user->email, 'password' => 'wrong-password'])
        ->assertRedirect(route('admin.login'))
        ->assertSessionHasErrors('email');

    $this->assertGuest();
});

test('signed-in admins skip the login page', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('admin.login'))
        ->assertRedirect(route('admin.dashboard'));
});

test('an admin can sign out', function () {
    $this->actingAs(User::factory()->create())
        ->post(route('admin.logout'))
        ->assertRedirect(route('admin.login'));

    $this->assertGuest();
});

test('repeated failed sign-ins are throttled', function () {
    $user = User::factory()->create(['password' => 'correct-horse-battery']);

    foreach (range(1, 5) as $attempt) {
        $this->post(route('admin.login.store'), ['email' => $user->email, 'password' => 'wrong-password']);
    }

    $this->post(route('admin.login.store'), ['email' => $user->email, 'password' => 'correct-horse-battery'])
        ->assertSessionHasErrors('email');

    $this->assertGuest();
});
