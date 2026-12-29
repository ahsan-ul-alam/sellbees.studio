<?php

use App\Http\Controllers\Admin\PasswordResetController;
use App\Mail\AdminPasswordReset;
use App\Models\User;
use App\Support\MailSettings;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutDefer();
    $this->user = User::factory()->create(['email' => 'owner@studio.test', 'password' => 'old-password-123']);
});

function configureResetEmails(array $overrides = []): void
{
    app(MailSettings::class)->save([
        'notify' => false,
        'recipients' => [],
        'host' => 'smtp.example.test',
        'port' => 587,
        'encryption' => 'tls',
        'username' => 'owner@studio.test',
        'password' => 'secret',
        'from_address' => 'hello@studio.test',
        'from_name' => '',
        ...$overrides,
    ]);
}

test('the sign-in page links to the forgot password page', function () {
    $this->get(route('admin.password.request'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/ForgotPassword'));
});

test('signed-in admins are sent to the dashboard instead', function () {
    $this->actingAs($this->user)
        ->get(route('admin.password.request'))
        ->assertRedirect(route('admin.dashboard'));
});

test('a reset link is emailed through the studio smtp account', function () {
    Mail::fake();
    configureResetEmails();

    $this->post(route('admin.password.email'), ['email' => 'owner@studio.test'])
        ->assertRedirect()
        ->assertInertiaFlash('success', PasswordResetController::LINK_SENT_MESSAGE);

    Mail::assertSent(AdminPasswordReset::class, fn (AdminPasswordReset $mail) => $mail->hasTo('owner@studio.test')
        && $mail->mailer === MailSettings::MAILER
        && $mail->from === [['name' => 'Sellbees Studio', 'address' => 'hello@studio.test']]
        && str_starts_with($mail->resetUrl, url('/admin/reset-password/'))
        && str_contains($mail->resetUrl, 'email=owner%40studio.test'));

    expect(DB::table('password_reset_tokens')->where('email', 'owner@studio.test')->exists())->toBeTrue();
});

test('before smtp is set up the reset link goes through the default mailer', function () {
    Mail::fake();

    $this->post(route('admin.password.email'), ['email' => 'owner@studio.test'])->assertSessionHasNoErrors();

    Mail::assertSent(AdminPasswordReset::class, fn (AdminPasswordReset $mail) => $mail->hasTo('owner@studio.test')
        && $mail->mailer !== MailSettings::MAILER);
});

test('an unknown email gets the same answer and no email', function () {
    Mail::fake();
    configureResetEmails();

    $this->post(route('admin.password.email'), ['email' => 'stranger@example.com'])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('success', PasswordResetController::LINK_SENT_MESSAGE);

    Mail::assertNothingSent();
});

test('a failing mail server is logged without telling the visitor', function () {
    Log::spy();
    configureResetEmails(['host' => '127.0.0.1', 'port' => 1]);

    $this->post(route('admin.password.email'), ['email' => 'owner@studio.test'])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('success', PasswordResetController::LINK_SENT_MESSAGE);

    Log::shouldHaveReceived('error')->once();
});

test('asking for reset links is rate limited', function () {
    Mail::fake();

    foreach (range(1, 5) as $attempt) {
        $this->post(route('admin.password.email'), ['email' => "someone{$attempt}@example.com"]);
    }

    $this->post(route('admin.password.email'), ['email' => 'owner@studio.test'])
        ->assertSessionHasErrors('email');

    Mail::assertNothingSent();
});

test('the reset page shows the token and email from the link', function () {
    $this->get(route('admin.password.reset', ['token' => 'abc123', 'email' => 'owner@studio.test']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/ResetPassword')
            ->where('token', 'abc123')
            ->where('email', 'owner@studio.test')
        );
});

test('a valid link sets the new password, signs out everywhere and works only once', function () {
    Event::fake([PasswordReset::class]);
    config(['session.driver' => 'database']);
    DB::table('sessions')->insert(['id' => 'old-browser', 'user_id' => $this->user->id, 'payload' => '', 'last_activity' => now()->timestamp]);
    $token = Password::createToken($this->user);

    $this->post(route('admin.password.update'), [
        'token' => $token,
        'email' => 'owner@studio.test',
        'password' => 'brand-new-pass-1',
        'password_confirmation' => 'brand-new-pass-1',
    ])
        ->assertRedirect(route('admin.login'))
        ->assertInertiaFlash('success', 'Your password has been changed. Sign in with the new one.');

    expect(Hash::check('brand-new-pass-1', $this->user->refresh()->password))->toBeTrue()
        ->and(DB::table('sessions')->where('id', 'old-browser')->exists())->toBeFalse();
    Event::assertDispatched(PasswordReset::class);
    $this->assertGuest();

    $this->post(route('admin.password.update'), [
        'token' => $token,
        'email' => 'owner@studio.test',
        'password' => 'another-pass-22',
        'password_confirmation' => 'another-pass-22',
    ])->assertSessionHasErrors(['email' => PasswordResetController::INVALID_LINK_MESSAGE]);

    expect(Hash::check('brand-new-pass-1', $this->user->refresh()->password))->toBeTrue();
});

test('a wrong or expired token changes nothing', function () {
    $token = Password::createToken($this->user);

    $this->post(route('admin.password.update'), [
        'token' => 'not-the-token',
        'email' => 'owner@studio.test',
        'password' => 'brand-new-pass-1',
        'password_confirmation' => 'brand-new-pass-1',
    ])->assertSessionHasErrors(['email' => PasswordResetController::INVALID_LINK_MESSAGE]);

    $this->travel(61)->minutes();

    $this->post(route('admin.password.update'), [
        'token' => $token,
        'email' => 'owner@studio.test',
        'password' => 'brand-new-pass-1',
        'password_confirmation' => 'brand-new-pass-1',
    ])->assertSessionHasErrors(['email' => PasswordResetController::INVALID_LINK_MESSAGE]);

    expect(Hash::check('old-password-123', $this->user->refresh()->password))->toBeTrue();
});

test('a token only works for the account it was made for', function () {
    $other = User::factory()->create(['email' => 'producer@studio.test']);
    $token = Password::createToken($other);

    $this->post(route('admin.password.update'), [
        'token' => $token,
        'email' => 'owner@studio.test',
        'password' => 'brand-new-pass-1',
        'password_confirmation' => 'brand-new-pass-1',
    ])->assertSessionHasErrors('email');

    expect(Hash::check('old-password-123', $this->user->refresh()->password))->toBeTrue();
});

test('the new password must meet the password rules', function () {
    $token = Password::createToken($this->user);

    $this->post(route('admin.password.update'), [
        'token' => $token,
        'email' => 'owner@studio.test',
        'password' => 'short',
        'password_confirmation' => 'short',
    ])->assertSessionHasErrors('password');
});

test('the reset email links to the reset page and says when it expires', function () {
    (new AdminPasswordReset('https://studio.test/admin/reset-password/abc?email=owner%40studio.test'))
        ->assertSeeInHtml('https://studio.test/admin/reset-password/abc?email=owner%40studio.test', false)
        ->assertSeeInHtml('expires in 60 minutes');
});
