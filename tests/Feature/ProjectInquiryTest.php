<?php

use App\Models\ProjectInquiry;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

/**
 * @return array<string, string>
 */
function validInquiry(array $overrides = []): array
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
        ...$overrides,
    ];
}

test('a visitor can submit a project inquiry', function () {
    $this->from(route('home'))
        ->post(route('inquiries.store'), validInquiry())
        ->assertRedirect(route('home'))
        ->assertSessionHasNoErrors();

    expect(ProjectInquiry::count())->toBe(1);

    $inquiry = ProjectInquiry::first();

    expect($inquiry)
        ->full_name->toBe('Jordan Rivers')
        ->email->toBe('jordan@example.com')
        ->service->toBe('commercial')
        ->budget->toBe('15k-50k')
        ->timeline->toBe('1-3-months')
        ->ip_address->toBe('127.0.0.1');
});

test('a successful inquiry flashes a success message', function () {
    $this->from(route('home'))
        ->post(route('inquiries.store'), validInquiry())
        ->assertRedirect(route('home'))
        ->assertInertiaFlash('success');
});

test('optional fields may be left empty', function () {
    $this->post(route('inquiries.store'), validInquiry([
        'phone' => '',
        'company' => '',
        'reference_url' => '',
    ]))->assertSessionHasNoErrors();

    expect(ProjectInquiry::first())
        ->phone->toBeNull()
        ->company->toBeNull()
        ->reference_url->toBeNull();
});

test('required fields are validated', function () {
    $this->post(route('inquiries.store'), [])
        ->assertSessionHasErrors(['full_name', 'email', 'service', 'budget', 'timeline', 'description']);

    expect(ProjectInquiry::count())->toBe(0);
});

test('invalid values are rejected', function (string $field, string $value) {
    $this->post(route('inquiries.store'), validInquiry([$field => $value]))
        ->assertSessionHasErrors($field);

    expect(ProjectInquiry::count())->toBe(0);
})->with([
    'malformed email' => ['email', 'not-an-email'],
    'unknown service' => ['service', 'catering'],
    'unknown budget' => ['budget', 'a-million'],
    'unknown timeline' => ['timeline', 'yesterday'],
    'short description' => ['description', 'Too short'],
    'non-http reference url' => ['reference_url', 'javascript:alert(1)'],
    'letters in phone' => ['phone', 'call me maybe'],
]);

test('inquiry submissions are rate limited', function () {
    foreach (range(1, 5) as $attempt) {
        $this->post(route('inquiries.store'), validInquiry())->assertSessionHasNoErrors();
    }

    $this->post(route('inquiries.store'), validInquiry())
        ->assertSessionHasErrors('form');

    expect(ProjectInquiry::count())->toBe(5);
});
