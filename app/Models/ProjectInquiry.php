<?php

namespace App\Models;

use App\Enums\InquiryStatus;
use Database\Factories\ProjectInquiryFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * A project inquiry submitted through the website's contact form.
 */
#[Fillable([
    'full_name',
    'email',
    'phone',
    'company',
    'service',
    'budget',
    'timeline',
    'description',
    'reference_url',
    'ip_address',
    'status',
    'notes',
])]
class ProjectInquiry extends Model
{
    /** @use HasFactory<ProjectInquiryFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'new',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => InquiryStatus::class,
            'read_at' => 'datetime',
        ];
    }

    /**
     * Inquiries nobody has opened in the admin panel yet.
     *
     * @param  Builder<self>  $query
     */
    public function scopeUnread(Builder $query): void
    {
        $query->whereNull('read_at');
    }

    /**
     * Inquiries whose name, email, company or message contain the term.
     *
     * @param  Builder<self>  $query
     */
    public function scopeSearch(Builder $query, string $term): void
    {
        $like = "%{$term}%";

        $query->where(fn (Builder $query) => $query
            ->whereLike('full_name', $like)
            ->orWhereLike('email', $like)
            ->orWhereLike('company', $like)
            ->orWhereLike('description', $like));
    }

    /**
     * Record that the inquiry has been opened, once.
     */
    public function markAsRead(): void
    {
        if ($this->read_at === null) {
            $this->forceFill(['read_at' => now()])->save();
        }
    }
}
