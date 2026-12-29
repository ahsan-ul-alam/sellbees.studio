<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

test('the command creates an admin user', function () {
    $this->artisan('studio:create-admin', ['email' => 'Producer@Studio.test', '--name' => 'Producer', '--password' => 'a-long-password-1'])
        ->assertSuccessful();

    $user = User::query()->where('email', 'producer@studio.test')->sole();

    expect($user->name)->toBe('Producer')
        ->and(Hash::check('a-long-password-1', $user->password))->toBeTrue();
});

test('the command resets the password of an existing admin', function () {
    $user = User::factory()->create(['email' => 'producer@studio.test']);

    $this->artisan('studio:create-admin', ['email' => 'producer@studio.test', '--name' => 'Producer', '--password' => 'another-long-password-2'])
        ->assertSuccessful();

    expect(User::query()->count())->toBe(1)
        ->and(Hash::check('another-long-password-2', $user->fresh()->password))->toBeTrue();
});

test('the command rejects a weak password', function (string $password) {
    $this->artisan('studio:create-admin', ['email' => 'producer@studio.test', '--name' => 'Producer', '--password' => $password])
        ->assertFailed();

    expect(User::query()->count())->toBe(0);
})->with(['too short' => 'short1', 'no numbers' => 'only-letters-here', 'no letters' => '1234567890123']);
