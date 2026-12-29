<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->user = User::factory()->create([
        'name' => 'Studio Owner',
        'email' => 'owner@studio.test',
        'password' => 'old-password-123',
    ]);

    $this->actingAs($this->user);
});

function addSession(string $id, ?int $userId): void
{
    DB::table('sessions')->insert([
        'id' => $id,
        'user_id' => $userId,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'test',
        'payload' => '',
        'last_activity' => now()->timestamp,
    ]);
}

test('guests cannot open or change the account page', function () {
    auth()->logout();

    $this->get(route('admin.account.edit'))->assertRedirect(route('admin.login'));
    $this->put(route('admin.account.password'), [
        'current_password' => 'old-password-123',
        'password' => 'new-password-456',
        'password_confirmation' => 'new-password-456',
    ])->assertRedirect(route('admin.login'));

    expect(Hash::check('old-password-123', $this->user->refresh()->password))->toBeTrue();
});

test('the account page shows the admin details and whether reset emails can be sent', function () {
    $this->get(route('admin.account.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Account')
            ->where('account.name', 'Studio Owner')
            ->where('account.email', 'owner@studio.test')
            ->where('resetEmailsWork', false)
            ->missing('account.password')
        );
});

test('the name can be changed without the password', function () {
    $this->put(route('admin.account.update'), ['name' => 'New Name', 'email' => 'owner@studio.test'])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('success', 'Account details saved.');

    expect($this->user->refresh()->name)->toBe('New Name');
});

test('changing the sign-in email needs the current password', function () {
    $this->put(route('admin.account.update'), ['name' => 'Studio Owner', 'email' => 'new@studio.test'])
        ->assertSessionHasErrors('current_password');

    $this->put(route('admin.account.update'), ['name' => 'Studio Owner', 'email' => 'new@studio.test', 'current_password' => 'wrong-password-1'])
        ->assertSessionHasErrors('current_password');

    expect($this->user->refresh()->email)->toBe('owner@studio.test');

    $this->put(route('admin.account.update'), ['name' => 'Studio Owner', 'email' => ' New@Studio.test ', 'current_password' => 'old-password-123'])
        ->assertSessionHasNoErrors();

    expect($this->user->refresh()->email)->toBe('new@studio.test');
});

test('the sign-in email cannot be taken from another admin', function () {
    User::factory()->create(['email' => 'producer@studio.test']);

    $this->put(route('admin.account.update'), ['name' => 'Studio Owner', 'email' => 'producer@studio.test', 'current_password' => 'old-password-123'])
        ->assertSessionHasErrors('email');
});

test('the password can be changed with the current one', function () {
    $this->put(route('admin.account.password'), [
        'current_password' => 'old-password-123',
        'password' => 'new-password-456',
        'password_confirmation' => 'new-password-456',
    ])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('success');

    expect(Hash::check('new-password-456', $this->user->refresh()->password))->toBeTrue();
    $this->assertAuthenticatedAs($this->user);
});

test('changing the password signs out other browsers and remembered logins', function () {
    config(['session.driver' => 'database']);
    $other = User::factory()->create();
    addSession('other-browser-1', $this->user->id);
    addSession('other-browser-2', $this->user->id);
    addSession('someone-else', $other->id);
    $rememberToken = $this->user->remember_token;

    $this->put(route('admin.account.password'), [
        'current_password' => 'old-password-123',
        'password' => 'new-password-456',
        'password_confirmation' => 'new-password-456',
    ])->assertSessionHasNoErrors();

    expect(DB::table('sessions')->whereIn('id', ['other-browser-1', 'other-browser-2'])->exists())->toBeFalse()
        ->and(DB::table('sessions')->where('id', 'someone-else')->exists())->toBeTrue()
        ->and($this->user->refresh()->remember_token)->not->toBe($rememberToken);
});

test('a password change is rejected', function (array $input, string $field) {
    $this->put(route('admin.account.password'), [
        'current_password' => 'old-password-123',
        'password' => 'new-password-456',
        'password_confirmation' => 'new-password-456',
        ...$input,
    ])->assertSessionHasErrors($field);

    expect(Hash::check('old-password-123', $this->user->refresh()->password))->toBeTrue();
})->with([
    'wrong current password' => [['current_password' => 'not-my-password-1'], 'current_password'],
    'too short' => [['password' => 'short1', 'password_confirmation' => 'short1'], 'password'],
    'no numbers' => [['password' => 'only-letters-here', 'password_confirmation' => 'only-letters-here'], 'password'],
    'confirmation mismatch' => [['password_confirmation' => 'something-else-789'], 'password'],
    'same as current' => [['password' => 'old-password-123', 'password_confirmation' => 'old-password-123'], 'password'],
]);

test('guessing the current password is rate limited', function () {
    foreach (range(1, 6) as $attempt) {
        $this->put(route('admin.account.password'), [
            'current_password' => "wrong-guess-{$attempt}",
            'password' => 'new-password-456',
            'password_confirmation' => 'new-password-456',
        ]);
    }

    $this->put(route('admin.account.password'), [
        'current_password' => 'old-password-123',
        'password' => 'new-password-456',
        'password_confirmation' => 'new-password-456',
    ])->assertSessionHasErrors(['current_password' => 'Too many attempts. Please wait a minute and try again.']);

    expect(Hash::check('old-password-123', $this->user->refresh()->password))->toBeTrue();
});
