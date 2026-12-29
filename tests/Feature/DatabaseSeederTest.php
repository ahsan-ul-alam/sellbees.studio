<?php

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

function initialAdmin(?string $email = 'Owner@Sellbees.test', ?string $password = 'Strong-pass-2026', string $name = 'Studio Owner'): void
{
    config(['auth.initial_admin' => ['name' => $name, 'email' => $email, 'password' => $password]]);
}

test('seeding creates the first admin account from the environment', function () {
    initialAdmin();

    $this->artisan('db:seed', ['--force' => true, '--no-interaction' => true])
        ->assertSuccessful()
        ->doesntExpectOutputToContain('Strong-pass-2026');

    $admin = User::query()->sole();

    expect($admin->email)->toBe('owner@sellbees.test')
        ->and($admin->name)->toBe('Studio Owner')
        ->and($admin->password)->not->toBe('Strong-pass-2026')
        ->and(Hash::check('Strong-pass-2026', $admin->password))->toBeTrue();
});

test('the seeded admin can sign in to the admin panel', function () {
    initialAdmin();
    $this->seed(DatabaseSeeder::class);

    $this->post(route('admin.login.store'), ['email' => 'owner@sellbees.test', 'password' => 'Strong-pass-2026'])
        ->assertRedirect(route('admin.dashboard'));

    $this->assertAuthenticated();
});

test('seeding again never changes or adds accounts', function () {
    initialAdmin();
    $this->seed(DatabaseSeeder::class);
    $hash = User::query()->sole()->password;

    initialAdmin('someone-else@sellbees.test', 'Different-pass-99');
    $this->artisan('db:seed', ['--force' => true, '--no-interaction' => true])->assertSuccessful();

    expect(User::query()->count())->toBe(1)
        ->and(User::query()->sole()->password)->toBe($hash);
});

test('seeding does nothing when an admin was already created another way', function () {
    $existing = User::factory()->create();
    initialAdmin();

    $this->seed(DatabaseSeeder::class);

    expect(User::query()->pluck('id')->all())->toBe([$existing->id]);
});

test('seeding without admin details fails loudly instead of leaving no way in', function () {
    initialAdmin(email: null, password: null);

    expect(fn () => $this->artisan('db:seed', ['--force' => true, '--no-interaction' => true])->run())
        ->toThrow(RuntimeException::class, 'Set ADMIN_EMAIL and ADMIN_PASSWORD');

    expect(User::query()->count())->toBe(0);
});

test('seeding refuses a weak password or invalid email', function (?string $email, ?string $password) {
    initialAdmin($email, $password);

    expect(fn () => $this->seed(DatabaseSeeder::class))
        ->toThrow(RuntimeException::class, 'The first admin account was not created');

    expect(User::query()->count())->toBe(0);
})->with([
    'short password' => ['owner@sellbees.test', 'abc123'],
    'letters only' => ['owner@sellbees.test', 'password-password'],
    'the old default' => ['owner@sellbees.test', 'password'],
    'invalid email' => ['not-an-email', 'Strong-pass-2026'],
]);

test('seeding creates no sample or test accounts', function () {
    initialAdmin();
    $this->seed(DatabaseSeeder::class);

    expect(User::query()->where('email', 'test@example.com')->exists())->toBeFalse()
        ->and(User::query()->count())->toBe(1);
});
