<?php

namespace App\Enums;

/**
 * Where a project inquiry stands in the studio's follow-up.
 */
enum InquiryStatus: string
{
    case New = 'new';
    case Contacted = 'contacted';
    case InProgress = 'in_progress';
    case Won = 'won';
    case Closed = 'closed';

    public function label(): string
    {
        return match ($this) {
            self::New => 'New',
            self::Contacted => 'Contacted',
            self::InProgress => 'In progress',
            self::Won => 'Won',
            self::Closed => 'Closed',
        };
    }

    /**
     * Every status as a value/label pair, in workflow order.
     *
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $status): array => ['value' => $status->value, 'label' => $status->label()],
            self::cases(),
        );
    }
}
