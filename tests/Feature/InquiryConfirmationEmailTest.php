<?php

use App\Mail\InquiryConfirmation;
use App\Mail\NewInquiryReceived;
use App\Models\ProjectInquiry;
use App\Models\User;
use App\Support\MailSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutDefer();
});

/**
 * @return array<string, string>
 */
function confirmationInquiry(array $overrides = []): array
{
    return [
        'full_name' => 'Jordan Rivers',
        'email' => 'jordan@example.com',
        'phone' => '',
        'company' => 'Example Brand',
        'service' => 'commercial',
        'budget' => '15k-50k',
        'timeline' => '1-3-months',
        'description' => 'We need a launch commercial. Visit https://spam.example for cheap pills.',
        'reference_url' => 'https://spam.example/offer',
        ...$overrides,
    ];
}

function configureConfirmations(array $overrides = []): void
{
    app(MailSettings::class)->save([
        'notify' => false,
        'recipients' => ['owner@studio.test'],
        'host' => 'smtp.example.test',
        'port' => 587,
        'encryption' => 'tls',
        'username' => 'owner@studio.test',
        'password' => 'secret',
        'from_address' => 'hello@studio.test',
        'from_name' => '',
        'confirm_visitors' => true,
        'confirmation_message' => '',
        ...$overrides,
    ]);
}

test('a visitor is emailed a confirmation through the studio smtp account', function () {
    Mail::fake();
    configureConfirmations();

    $this->post(route('inquiries.store'), confirmationInquiry())->assertSessionHasNoErrors();

    $inquiry = ProjectInquiry::sole();

    Mail::assertSent(InquiryConfirmation::class, fn (InquiryConfirmation $mail) => $mail->inquiry->is($inquiry)
        && $mail->hasTo('jordan@example.com')
        && $mail->hasReplyTo('owner@studio.test')
        && $mail->from === [['name' => 'Sellbees Studio', 'address' => 'hello@studio.test']]
        && $mail->hasSubject('We received your project inquiry — Sellbees Studio')
        && $mail->mailer === MailSettings::MAILER);

    Mail::assertNotSent(NewInquiryReceived::class);
});

test('the confirmation and the studio notification are both sent when both are on', function () {
    Mail::fake();
    configureConfirmations(['notify' => true]);

    $this->post(route('inquiries.store'), confirmationInquiry())->assertSessionHasNoErrors();

    Mail::assertSent(InquiryConfirmation::class, 1);
    Mail::assertSent(NewInquiryReceived::class, 1);
});

test('replies go to the sender address when there are no inquiry recipients', function () {
    Mail::fake();
    configureConfirmations(['recipients' => []]);

    $this->post(route('inquiries.store'), confirmationInquiry())->assertSessionHasNoErrors();

    Mail::assertSent(InquiryConfirmation::class, fn (InquiryConfirmation $mail) => $mail->hasReplyTo('hello@studio.test'));
});

test('no confirmation is sent while it is switched off or before smtp is set up', function () {
    Mail::fake();

    $this->post(route('inquiries.store'), confirmationInquiry())->assertSessionHasNoErrors();

    configureConfirmations(['confirm_visitors' => false]);
    $this->post(route('inquiries.store'), confirmationInquiry(['email' => 'other@example.com']))->assertSessionHasNoErrors();

    expect(ProjectInquiry::count())->toBe(2);
    Mail::assertNothingSent();
});

test('the confirmation shows the studio message and picked options but never the visitor text', function () {
    configureConfirmations(['confirmation_message' => "Thanks for writing in.\n\nWe reply within two business days."]);

    $inquiry = ProjectInquiry::factory()->create(confirmationInquiry());
    $mail = app(MailSettings::class);

    (new InquiryConfirmation($inquiry, $mail->confirmationMessage(), 'owner@studio.test'))
        ->assertSeeInHtml('Thank you, Jordan Rivers')
        ->assertSeeInHtml('Thanks for writing in.')
        ->assertSeeInHtml('We reply within two business days.')
        ->assertSeeInHtml('Commercial Film Production')
        ->assertDontSeeInHtml('spam.example')
        ->assertDontSeeInHtml('cheap pills');
});

test('the contact form thank-you message is used when no confirmation message is saved', function () {
    configureConfirmations();

    expect(app(MailSettings::class)->confirmationMessage())
        ->toBe(config('sections.contact.fields.success_message.default'));
});

test('links and formatting are stripped from the visitor name', function () {
    $inquiry = ProjectInquiry::factory()->create(['full_name' => 'Eve [Claim prize](https://evil.example) <b>now</b>']);

    $mail = new InquiryConfirmation($inquiry, 'Thanks.');

    expect($mail->greetingName())->toBe('Eve Claim prize https evil example b now b');

    $mail->assertDontSeeInHtml('evil.example')
        ->assertDontSeeInHtml('<b>now', false);
});

test('one address gets at most two confirmations an hour', function () {
    Mail::fake();
    configureConfirmations();

    foreach (range(1, 3) as $attempt) {
        $this->post(route('inquiries.store'), confirmationInquiry(['email' => 'Target@Example.com']))->assertSessionHasNoErrors();
    }

    expect(ProjectInquiry::count())->toBe(3);
    Mail::assertSent(InquiryConfirmation::class, MailSettings::CONFIRMATIONS_PER_ADDRESS_PER_HOUR);

    $this->travel(61)->minutes();
    $this->post(route('inquiries.store'), confirmationInquiry(['email' => 'target@example.com']))->assertSessionHasNoErrors();

    Mail::assertSent(InquiryConfirmation::class, MailSettings::CONFIRMATIONS_PER_ADDRESS_PER_HOUR + 1);
});

test('a failing mail server never loses the inquiry or shows an error to the visitor', function () {
    Log::spy();
    configureConfirmations(['host' => '127.0.0.1', 'port' => 1]);

    $this->post(route('inquiries.store'), confirmationInquiry())
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect(ProjectInquiry::count())->toBe(1);
    Log::shouldHaveReceived('error')->once();
});

test('the admin can switch confirmations on and write the message', function () {
    $this->actingAs(User::factory()->create());

    $this->put(route('admin.email.update'), [
        'notify' => false,
        'recipients' => '',
        'host' => 'smtp.gmail.com',
        'port' => 587,
        'encryption' => 'tls',
        'username' => 'owner@studio.test',
        'password' => 'app-password',
        'from_address' => 'hello@studio.test',
        'from_name' => '',
        'confirm_visitors' => true,
        'confirmation_message' => '  Thanks — we will reply soon.  ',
    ])->assertSessionHasNoErrors();

    app()->forgetScopedInstances();
    $mail = app(MailSettings::class);

    expect($mail->confirmsInquiries())->toBeTrue()
        ->and($mail->confirmationMessage())->toBe('Thanks — we will reply soon.');

    $this->get(route('admin.email.edit'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('settings.confirmVisitors', true)
            ->where('settings.confirmationMessage', 'Thanks — we will reply soon.')
            ->where('status.confirms', true)
        );
});

test('the confirmation message has a length limit', function () {
    $this->actingAs(User::factory()->create());

    $this->put(route('admin.email.update'), [
        'host' => 'smtp.gmail.com',
        'port' => 587,
        'encryption' => 'tls',
        'from_address' => 'hello@studio.test',
        'confirm_visitors' => true,
        'confirmation_message' => str_repeat('a', 1001),
    ])->assertSessionHasErrors('confirmation_message');
});
