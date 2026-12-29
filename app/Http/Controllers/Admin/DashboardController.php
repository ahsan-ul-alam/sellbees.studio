<?php

namespace App\Http\Controllers\Admin;

use App\Enums\InquiryStatus;
use App\Http\Controllers\Controller;
use App\Models\ProjectInquiry;
use App\Models\SiteSection;
use App\Support\MailSettings;
use App\Support\SiteContent;
use Carbon\CarbonImmutable;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const int TREND_DAYS = 30;

    private const int RECENT_LIMIT = 5;

    /**
     * Overview of inquiries and the website: headline numbers, the last 30
     * days of inquiries, the pipeline, popular services and recent messages.
     */
    public function __invoke(SiteContent $content, MailSettings $mail): Response
    {
        $today = CarbonImmutable::today();
        $trendStart = $today->subDays(self::TREND_DAYS - 1);
        $weekStart = $today->subDays(6);
        $previousWeekStart = $today->subDays(13);

        $statusCounts = ProjectInquiry::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->map(fn (mixed $total): int => (int) $total);

        $total = $statusCounts->sum();
        $won = $statusCounts->get(InquiryStatus::Won->value, 0);
        $decided = $won + $statusCounts->get(InquiryStatus::Closed->value, 0);

        $dailyCounts = ProjectInquiry::query()
            ->where('created_at', '>=', $trendStart)
            ->pluck('created_at')
            ->countBy(fn (mixed $createdAt): string => $createdAt->toDateString());

        $countBetween = fn (CarbonImmutable $from, CarbonImmutable $to): int => $dailyCounts
            ->filter(fn (int $count, string $date): bool => $date >= $from->toDateString() && $date <= $to->toDateString())
            ->sum();

        $options = $content->inquiryOptions();

        $services = ProjectInquiry::query()
            ->selectRaw('service, count(*) as total')
            ->groupBy('service')
            ->orderByDesc('total')
            ->pluck('total', 'service')
            ->map(fn (mixed $count, string $service): array => [
                'label' => $options['services'][$service] ?? $service,
                'count' => (int) $count,
            ])
            ->values();

        $sections = $content->sections();
        $lastEditedAt = SiteSection::query()->max('updated_at');

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'total' => $total,
                'unread' => ProjectInquiry::query()->unread()->count(),
                'thisWeek' => $countBetween($weekStart, $today),
                'previousWeek' => $countBetween($previousWeekStart, $weekStart->subDay()),
                'won' => $won,
                'winRate' => $decided > 0 ? (int) round($won / $decided * 100) : null,
            ],
            'trend' => collect(range(0, self::TREND_DAYS - 1))
                ->map(function (int $offset) use ($trendStart, $dailyCounts): array {
                    $date = $trendStart->addDays($offset)->toDateString();

                    return ['date' => $date, 'count' => $dailyCounts->get($date, 0)];
                })
                ->all(),
            'pipeline' => array_map(fn (array $status): array => [
                ...$status,
                'count' => $statusCounts->get($status['value'], 0),
            ], InquiryStatus::options()),
            'services' => $services,
            'recent' => ProjectInquiry::query()
                ->latest()
                ->limit(self::RECENT_LIMIT)
                ->get()
                ->map(fn (ProjectInquiry $inquiry): array => [
                    'id' => $inquiry->id,
                    'fullName' => $inquiry->full_name,
                    'service' => $options['services'][$inquiry->service] ?? $inquiry->service,
                    'status' => $inquiry->status->value,
                    'isUnread' => $inquiry->read_at === null,
                    'receivedAt' => $inquiry->created_at->toIso8601String(),
                ]),
            'statuses' => InquiryStatus::options(),
            'emailNotifications' => $mail->notifiesInquiries(),
            'website' => [
                'shown' => count(array_filter($sections, fn (array $section): bool => $section['enabled'])),
                'total' => count($sections),
                'sections' => array_map(fn (array $section): array => [
                    'key' => $section['key'],
                    'label' => $section['label'],
                    'enabled' => $section['enabled'],
                ], $sections),
                'lastEditedAt' => $lastEditedAt === null ? null : CarbonImmutable::parse($lastEditedAt)->toIso8601String(),
            ],
        ]);
    }
}
