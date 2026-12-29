<?php

use App\Mail\NewInquiryReceived;
use App\Models\ProjectInquiry;
use App\Support\MailSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutDefer();
});

/**
 * @return array<string, string>
 */
function inquiryFormData(): array
{
    return [
        'full_name' => 'Jordan Rivers',
        'email' => 'jordan@example.com',
        'phone' => '+1 (555) 010-2000',
        'company' => 'Example Brand',
        'service' => 'commercial',
        'budget' => '15k-50k',
        'timeline' => '1-3-months',
        'description' => 'We need a 60 second launch commercial plus social cut-downs for a new product line.',
        'reference_url' => 'https://example.com/inspiration',
    ];
}

function configureInquiryEmails(array $overrides = []): void
{
    app(MailSettings::class)->save([
        'notify' => true,
        'recipients' => ['owner@studio.test', 'producer@studio.test'],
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

test('a new inquiry is emailed to the studio and saved for the dashboard', function () {
    Mail::fake();
    configureInquiryEmails();

    $this->post(route('inquiries.store'), inquiryFormData())->assertSessionHasNoErrors();

    $inquiry = ProjectInquiry::sole();

    Mail::assertSent(NewInquiryReceived::class, fn (NewInquiryReceived $mail) => $mail->inquiry->is($inquiry)
        && $mail->hasTo('owner@studio.test')
        && $mail->hasTo('producer@studio.test')
        && $mail->hasReplyTo('jordan@example.com', 'Jordan Rivers')
        && $mail->from === [['name' => 'Sellbees Studio', 'address' => 'hello@studio.test']]
        && $mail->hasSubject('New project inquiry from Jordan Rivers')
        && $mail->mailer === MailSettings::MAILER);
});

test('the email shows the inquiry with readable labels and a link to the admin panel', function () {
    $inquiry = ProjectInquiry::factory()->create([
        'full_name' => 'Jordan Rivers',
        'service' => 'commercial',
        'budget' => 'under-5k',
        'description' => 'A <b>launch</b> film.',
    ]);

    (new NewInquiryReceived($inquiry))
        ->assertSeeInHtml('Commercial Film Production')
        ->assertSeeInHtml('Under $5,000')
        ->assertSeeInHtml('&lt;b&gt;launch&lt;/b&gt;', false)
        ->assertDontSeeInHtml('<b>launch</b>', false)
        ->assertSeeInHtml(route('admin.inquiries.show', $inquiry));
});

test('no email is sent while notifications are switched off', function () {
    Mail::fake();
    configureInquiryEmails(['notify' => false]);

    $this->post(route('inquiries.store'), inquiryFormData())->assertSessionHasNoErrors();

    expect(ProjectInquiry::count())->toBe(1);
    Mail::assertNothingSent();
});

test('no email is sent before an SMTP account is set up', function () {
    Mail::fake();

    $this->post(route('inquiries.store'), inquiryFormData())->assertSessionHasNoErrors();

    Mail::assertNothingSent();
});

test('a failing mail server never loses the inquiry', function () {
    Log::spy();
    configureInquiryEmails(['host' => '127.0.0.1', 'port' => 1]);

    $this->post(route('inquiries.store'), inquiryFormData())
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect(ProjectInquiry::count())->toBe(1);
    Log::shouldHaveReceived('error')->once();
});
