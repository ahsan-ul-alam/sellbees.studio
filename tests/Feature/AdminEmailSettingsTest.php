<?php

use App\Mail\TestEmail;
use App\Models\Setting;
use App\Models\User;
use App\Support\MailSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->user = User::factory()->create(['email' => 'owner@studio.test']);
    $this->actingAs($this->user);
});

/**
 * @return array<string, mixed>
 */
function emailForm(array $overrides = []): array
{
    return [
        'notify' => true,
        'recipients' => 'owner@studio.test, Producer@Studio.test',
        'host' => 'smtp.gmail.com',
        'port' => 587,
        'encryption' => 'tls',
        'username' => 'owner@studio.test',
        'password' => 'app-password-1234',
        'from_address' => 'hello@studio.test',
        'from_name' => 'Sellbees Studio',
        ...$overrides,
    ];
}

test('the settings page suggests the admin as recipient and never shows the password', function () {
    $this->get(route('admin.email.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Email')
            ->where('settings.recipients', 'owner@studio.test')
            ->where('settings.hasPassword', false)
            ->where('status.notifies', false)
        );

    app(MailSettings::class)->save(emailForm(['recipients' => ['owner@studio.test']]));

    $this->get(route('admin.email.edit'))
        ->assertDontSee('app-password-1234')
        ->assertInertia(fn (Assert $page) => $page
            ->where('settings.hasPassword', true)
            ->missing('settings.password')
            ->where('status.notifies', true)
        );
});

test('settings are saved encrypted with the recipients split into a list', function () {
    $this->put(route('admin.email.update'), emailForm())
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('success', 'Email settings saved. New inquiries will be emailed to you — send a test email to check.');

    expect(DB::table('settings')->value('value'))->not->toContain('app-password-1234');
    expect(Setting::first()->value)
        ->recipients->toBe(['owner@studio.test', 'producer@studio.test'])
        ->password->toBe('app-password-1234')
        ->port->toBe(587);
});

test('settings can be saved with an empty recipient list while notifications are off', function () {
    $this->put(route('admin.email.update'), emailForm(['notify' => false, 'recipients' => '']))
        ->assertSessionHasNoErrors();

    expect(Setting::first()->value['recipients'])->toBe([]);
});

test('leaving the password empty keeps the saved one', function () {
    app(MailSettings::class)->save(emailForm(['recipients' => ['owner@studio.test']]));

    $this->put(route('admin.email.update'), emailForm(['password' => '', 'port' => 465, 'encryption' => 'ssl']))->assertSessionHasNoErrors();

    expect(Setting::first()->value)->password->toBe('app-password-1234')->encryption->toBe('ssl');
});

test('invalid settings are rejected', function (array $overrides, string $field) {
    $this->put(route('admin.email.update'), emailForm($overrides))->assertSessionHasErrors($field);

    expect(Setting::count())->toBe(0);
})->with([
    'no recipients while notifying' => [['recipients' => ''], 'recipients'],
    'a bad recipient' => [['recipients' => 'owner@studio.test, not-an-email'], 'recipients.1'],
    'too many recipients' => [['recipients' => 'a@x.test,b@x.test,c@x.test,d@x.test,e@x.test,f@x.test'], 'recipients'],
    'a URL as the server' => [['host' => 'https://smtp.gmail.com'], 'host'],
    'an impossible port' => [['port' => 70000], 'port'],
    'unknown encryption' => [['encryption' => 'starttls'], 'encryption'],
    'a bad sender' => [['from_address' => 'hello'], 'from_address'],
]);

test('a test email is sent through the saved account to the recipients', function () {
    Mail::fake();
    app(MailSettings::class)->save(emailForm(['recipients' => ['owner@studio.test', 'producer@studio.test']]));

    $this->post(route('admin.email.test'))
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('success', 'Test email sent to owner@studio.test, producer@studio.test. Check the inbox (and spam folder).');

    Mail::assertSent(TestEmail::class, fn (TestEmail $mail) => $mail->hasTo('owner@studio.test')
        && $mail->hasTo('producer@studio.test')
        && $mail->from === [['name' => 'Sellbees Studio', 'address' => 'hello@studio.test']]
        && $mail->mailer === MailSettings::MAILER);

    expect(config('mail.mailers.studio'))
        ->host->toBe('smtp.gmail.com')
        ->port->toBe(587)
        ->scheme->toBe('smtp')
        ->require_tls->toBe('true');
});

test('port 465 with SSL uses an implicit TLS connection', function () {
    app(MailSettings::class)->save(emailForm(['recipients' => ['owner@studio.test'], 'port' => 465, 'encryption' => 'ssl']));

    app(MailSettings::class)->mailer();

    expect(config('mail.mailers.studio.scheme'))->toBe('smtps');
});

test('a failed test email shows the server error', function () {
    app(MailSettings::class)->save(emailForm(['recipients' => ['owner@studio.test'], 'host' => '127.0.0.1', 'port' => 1]));

    $this->post(route('admin.email.test'))->assertSessionHasErrors('connection');
});

test('a test email needs an SMTP account', function () {
    Mail::fake();

    $this->post(route('admin.email.test'))->assertSessionHasErrors(['connection' => 'Save your SMTP server and sender email first.']);

    Mail::assertNothingSent();
});

test('the settings can be removed', function () {
    app(MailSettings::class)->save(emailForm(['recipients' => ['owner@studio.test']]));

    $this->delete(route('admin.email.destroy'))->assertRedirect();

    expect(Setting::count())->toBe(0)->and(app(MailSettings::class)->notifiesInquiries())->toBeFalse();
});

test('the dashboard shows whether inquiry emails are on', function () {
    $this->get(route('admin.dashboard'))->assertInertia(fn (Assert $page) => $page->where('emailNotifications', false));

    app(MailSettings::class)->save(emailForm(['recipients' => ['owner@studio.test']]));

    $this->get(route('admin.dashboard'))->assertInertia(fn (Assert $page) => $page->where('emailNotifications', true));
});

test('guests cannot see or change the email settings', function () {
    auth()->logout();
    Mail::fake();

    $this->get(route('admin.email.edit'))->assertRedirect(route('admin.login'));
    $this->put(route('admin.email.update'), emailForm())->assertRedirect(route('admin.login'));
    $this->post(route('admin.email.test'))->assertRedirect(route('admin.login'));
    $this->delete(route('admin.email.destroy'))->assertRedirect(route('admin.login'));

    expect(Setting::count())->toBe(0);
    Mail::assertNothingSent();
});
