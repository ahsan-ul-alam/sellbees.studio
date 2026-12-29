<?php

namespace App\Http\Controllers\Admin;

use App\Enums\InquiryStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateInquiryRequest;
use App\Models\ProjectInquiry;
use App\Support\SiteContent;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class InquiryController extends Controller
{
    private const int PER_PAGE = 20;

    /**
     * The inbox of project inquiries, newest first, with status filter and search.
     */
    public function index(Request $request, SiteContent $content): Response
    {
        $filters = $this->filters($request);
        $labels = $content->inquiryOptions();

        $inquiries = $this->filteredQuery($filters)
            ->latest()
            ->paginate(self::PER_PAGE)
            ->withQueryString()
            ->through(fn (ProjectInquiry $inquiry): array => [
                'id' => $inquiry->id,
                'fullName' => $inquiry->full_name,
                'email' => $inquiry->email,
                'company' => $inquiry->company,
                'service' => $labels['services'][$inquiry->service] ?? $inquiry->service,
                'budget' => $labels['budgets'][$inquiry->budget] ?? $inquiry->budget,
                'status' => $inquiry->status->value,
                'isUnread' => $inquiry->read_at === null,
                'excerpt' => str($inquiry->description)->squish()->limit(140)->toString(),
                'receivedAt' => $inquiry->created_at->toIso8601String(),
            ]);

        $statusCounts = ProjectInquiry::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return Inertia::render('Admin/Inquiries/Index', [
            'inquiries' => $inquiries,
            'filters' => $filters,
            'statuses' => InquiryStatus::options(),
            'counts' => [
                'all' => (int) $statusCounts->sum(),
                'unread' => ProjectInquiry::query()->unread()->count(),
                ...array_map('intval', $statusCounts->all()),
            ],
        ]);
    }

    /**
     * One inquiry in full. Opening it marks it as read.
     */
    public function show(ProjectInquiry $inquiry, SiteContent $content): Response
    {
        $inquiry->markAsRead();
        $labels = $content->inquiryOptions();

        return Inertia::render('Admin/Inquiries/Show', [
            'inquiry' => [
                'id' => $inquiry->id,
                'fullName' => $inquiry->full_name,
                'email' => $inquiry->email,
                'phone' => $inquiry->phone,
                'company' => $inquiry->company,
                'service' => $labels['services'][$inquiry->service] ?? $inquiry->service,
                'budget' => $labels['budgets'][$inquiry->budget] ?? $inquiry->budget,
                'timeline' => $labels['timelines'][$inquiry->timeline] ?? $inquiry->timeline,
                'description' => $inquiry->description,
                'referenceUrl' => $inquiry->reference_url,
                'status' => $inquiry->status->value,
                'notes' => $inquiry->notes ?? '',
                'receivedAt' => $inquiry->created_at->toIso8601String(),
                'readAt' => $inquiry->read_at?->toIso8601String(),
            ],
            'statuses' => InquiryStatus::options(),
        ]);
    }

    /**
     * Save the inquiry's status and the team's private notes.
     */
    public function update(UpdateInquiryRequest $request, ProjectInquiry $inquiry): RedirectResponse
    {
        $inquiry->update([
            'status' => $request->validated('status'),
            'notes' => $request->validated('notes'),
        ]);

        return Inertia::flash('success', 'Inquiry updated.')->back();
    }

    /**
     * Put an inquiry back in the unread pile.
     */
    public function markUnread(ProjectInquiry $inquiry): RedirectResponse
    {
        $inquiry->forceFill(['read_at' => null])->save();

        Inertia::flash('success', 'Marked as unread.');

        return redirect()->route('admin.inquiries.index');
    }

    /**
     * Delete an inquiry permanently.
     */
    public function destroy(ProjectInquiry $inquiry): RedirectResponse
    {
        $inquiry->delete();

        Inertia::flash('success', 'Inquiry deleted.');

        return redirect()->route('admin.inquiries.index');
    }

    /**
     * Download the inquiries matching the current filters as a CSV file.
     */
    public function export(Request $request, SiteContent $content): StreamedResponse
    {
        $query = $this->filteredQuery($this->filters($request))->latest();
        $labels = $content->inquiryOptions();

        return response()->streamDownload(function () use ($query, $labels): void {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['Received', 'Name', 'Email', 'Phone', 'Company', 'Service', 'Budget', 'Timeline', 'Status', 'Message', 'Reference link', 'Notes'], escape: '');

            foreach ($query->lazy() as $inquiry) {
                fputcsv($handle, array_map($this->csvSafe(...), [
                    $inquiry->created_at->toDateTimeString(),
                    $inquiry->full_name,
                    $inquiry->email,
                    $inquiry->phone,
                    $inquiry->company,
                    $labels['services'][$inquiry->service] ?? $inquiry->service,
                    $labels['budgets'][$inquiry->budget] ?? $inquiry->budget,
                    $labels['timelines'][$inquiry->timeline] ?? $inquiry->timeline,
                    $inquiry->status->label(),
                    $inquiry->description,
                    $inquiry->reference_url,
                    $inquiry->notes,
                ]), escape: '');
            }

            fclose($handle);
        }, 'inquiries-'.now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * @return array{status: string|null, search: string}
     */
    private function filters(Request $request): array
    {
        $validated = $request->validate([
            'status' => ['nullable', 'string', Rule::in(['unread', ...array_column(InquiryStatus::cases(), 'value')])],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        return [
            'status' => $validated['status'] ?? null,
            'search' => trim($validated['search'] ?? ''),
        ];
    }

    /**
     * @param  array{status: string|null, search: string}  $filters
     * @return Builder<ProjectInquiry>
     */
    private function filteredQuery(array $filters): Builder
    {
        return ProjectInquiry::query()
            ->when($filters['status'] === 'unread', fn (Builder $query) => $query->unread())
            ->when($filters['status'] !== null && $filters['status'] !== 'unread', fn (Builder $query) => $query->where('status', $filters['status']))
            ->when($filters['search'] !== '', fn (Builder $query) => $query->search($filters['search']));
    }

    /**
     * Stop spreadsheet apps from running a cell that starts like a formula.
     */
    private function csvSafe(?string $value): string
    {
        $value ??= '';

        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
