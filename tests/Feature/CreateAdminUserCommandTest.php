<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

test('the command creates an admin user', function () {
    $this->artisan('studio:create-admin', ['email' => 'Producer@Studio.test', '--name' => 'Producer', '--password' => 'a-long-password'])
        ->assertSuccessful();

    $user = User::query()->where('email', 'producer@studio.test')->sole();

    expect($user->name)->toBe('Producer')
        ->and(Hash::check('a-long-password', $user->password))->toBeTrue();
});

test('the command resets the password of an existing admin', function () {
    $user = User::factory()->create(['email' => 'producer@studio.test']);

    $this->artisan('studio:create-admin', ['email' => 'producer@studio.test', '--name' => 'Producer', '--password' => 'another-long-password'])
        ->assertSuccessful();

    expect(User::query()->count())->toBe(1)
        ->and(Hash::check('another-long-password', $user->fresh()->password))->toBeTrue();
});

test('the command rejects a short password', function () {
    $this->artisan('studio:create-admin', ['email' => 'producer@studio.test', '--name' => 'Producer', '--password' => 'short'])
        ->assertFailed();

    expect(User::query()->count())->toBe(0);
});
