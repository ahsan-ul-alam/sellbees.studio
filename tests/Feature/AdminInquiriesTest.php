<?php

use App\Enums\InquiryStatus;
use App\Models\ProjectInquiry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->actingAs(User::factory()->create());
});

test('the inbox lists inquiries newest first with readable option labels', function () {
    ProjectInquiry::factory()->create(['full_name' => 'Older Lead', 'created_at' => now()->subDay()]);
    ProjectInquiry::factory()->create(['full_name' => 'Newest Lead', 'service' => 'commercial', 'budget' => 'under-5k']);

    $this->get(route('admin.inquiries.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Inquiries/Index')
            ->has('inquiries.data', 2)
            ->where('inquiries.data.0.fullName', 'Newest Lead')
            ->where('inquiries.data.0.service', 'Commercial Film Production')
            ->where('inquiries.data.0.budget', 'Under $5,000')
            ->where('inquiries.data.0.status', 'new')
            ->where('inquiries.data.0.isUnread', true)
            ->where('counts.all', 2)
            ->where('counts.unread', 2)
            ->where('counts.new', 2)
        );
});

test('the inbox filters by status, unread and search', function () {
    ProjectInquiry::factory()->create(['full_name' => 'Ada Lovelace', 'status' => InquiryStatus::Won]);
    ProjectInquiry::factory()->create(['full_name' => 'Grace Hopper', 'read_at' => now()]);
    ProjectInquiry::factory()->create(['full_name' => 'Alan Turing', 'company' => 'Bletchley Films']);

    $this->get(route('admin.inquiries.index', ['status' => 'won']))
        ->assertInertia(fn (Assert $page) => $page->has('inquiries.data', 1)->where('inquiries.data.0.fullName', 'Ada Lovelace'));

    $this->get(route('admin.inquiries.index', ['status' => 'unread']))
        ->assertInertia(fn (Assert $page) => $page->has('inquiries.data', 2));

    $this->get(route('admin.inquiries.index', ['search' => 'bletchley']))
        ->assertInertia(fn (Assert $page) => $page
            ->has('inquiries.data', 1)
            ->where('inquiries.data.0.fullName', 'Alan Turing')
            ->where('filters.search', 'bletchley')
        );
});

test('an unknown status filter is rejected', function () {
    $this->get(route('admin.inquiries.index', ['status' => 'bogus']))->assertSessionHasErrors('status');
});

test('opening an inquiry marks it as read and lowers the unread count', function () {
    $inquiry = ProjectInquiry::factory()->create();

    expect($inquiry->read_at)->toBeNull();

    $this->get(route('admin.inquiries.show', $inquiry))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Inquiries/Show')
            ->where('inquiry.email', $inquiry->email)
            ->where('admin.unreadInquiries', 0)
        );

    expect($inquiry->fresh()->read_at)->not->toBeNull();
});

test('the admin pages share the unread inquiry count', function () {
    ProjectInquiry::factory()->count(3)->create();

    $this->get(route('admin.sections.index'))
        ->assertInertia(fn (Assert $page) => $page->where('admin.unreadInquiries', 3));
});

test('visitors to the website get no admin data', function () {
    auth()->logout();
    ProjectInquiry::factory()->create();

    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->where('admin', null));
});

test('the status and private notes can be updated', function () {
    $inquiry = ProjectInquiry::factory()->create();

    $this->put(route('admin.inquiries.update', $inquiry), ['status' => 'contacted', 'notes' => 'Called on Monday.'])
        ->assertRedirect()
        ->assertInertiaFlash('success', 'Inquiry updated.');

    expect($inquiry->fresh())
        ->status->toBe(InquiryStatus::Contacted)
        ->notes->toBe('Called on Monday.');
});

test('an invalid status is rejected', function () {
    $inquiry = ProjectInquiry::factory()->create();

    $this->put(route('admin.inquiries.update', $inquiry), ['status' => 'archived'])->assertSessionHasErrors('status');

    expect($inquiry->fresh()->status)->toBe(InquiryStatus::New);
});

test('an inquiry can be marked unread again', function () {
    $inquiry = ProjectInquiry::factory()->create(['read_at' => now()]);

    $this->post(route('admin.inquiries.unread', $inquiry))->assertRedirect(route('admin.inquiries.index'));

    expect($inquiry->fresh()->read_at)->toBeNull();
});

test('an inquiry can be deleted', function () {
    $inquiry = ProjectInquiry::factory()->create();

    $this->delete(route('admin.inquiries.destroy', $inquiry))->assertRedirect(route('admin.inquiries.index'));

    $this->assertModelMissing($inquiry);
});

test('inquiries export as CSV with formula-like cells neutralised', function () {
    ProjectInquiry::factory()->create(['full_name' => '=HYPERLINK("http://evil.test")', 'service' => 'commercial']);
    ProjectInquiry::factory()->create(['full_name' => 'Plain Name', 'status' => InquiryStatus::Closed]);

    $response = $this->get(route('admin.inquiries.export'));

    $response->assertOk()->assertDownload('inquiries-'.now()->format('Y-m-d').'.csv');

    $csv = $response->streamedContent();

    expect($csv)
        ->toContain('Received,Name,Email')
        ->toContain('Commercial Film Production')
        ->toContain("'=HYPERLINK")
        ->toContain('Plain Name');

    expect($this->get(route('admin.inquiries.export', ['status' => 'closed']))->streamedContent())
        ->toContain('Plain Name')
        ->not->toContain('HYPERLINK');
});

test('guests cannot see or change inquiries', function () {
    auth()->logout();
    $inquiry = ProjectInquiry::factory()->create();

    $this->get(route('admin.inquiries.index'))->assertRedirect(route('admin.login'));
    $this->get(route('admin.inquiries.show', $inquiry))->assertRedirect(route('admin.login'));
    $this->get(route('admin.inquiries.export'))->assertRedirect(route('admin.login'));
    $this->put(route('admin.inquiries.update', $inquiry), ['status' => 'won'])->assertRedirect(route('admin.login'));
    $this->delete(route('admin.inquiries.destroy', $inquiry))->assertRedirect(route('admin.login'));

    $this->assertModelExists($inquiry);
    expect($inquiry->fresh()->read_at)->toBeNull();
});
