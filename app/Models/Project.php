<?php

namespace App\Models;

use Database\Factories\ProjectFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A production shown in the "Featured productions" section, with its own
 * case study page at /work/{slug}. Managed in the admin panel's Projects area.
 */
#[Fillable([
    'slug',
    'title',
    'category',
    'client',
    'year',
    'duration',
    'image',
    'video',
    'summary',
    'description',
    'services',
    'gallery',
    'is_published',
    'position',
])]
class Project extends Model
{
    /** @use HasFactory<ProjectFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'is_published' => true,
        'position' => 0,
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'services' => 'array',
            'gallery' => 'array',
            'is_published' => 'boolean',
            'position' => 'integer',
        ];
    }

    /**
     * Keep old page addresses working: when the slug changes, the old one
     * becomes a redirect to this project. A slug in use as a live address is
     * never also a redirect, so a project that takes over an old address wins.
     */
    protected static function booted(): void
    {
        static::created(function (Project $project): void {
            ProjectRedirect::query()->where('slug', $project->slug)->delete();
        });

        static::updated(function (Project $project): void {
            if (! $project->wasChanged('slug')) {
                return;
            }

            ProjectRedirect::query()->where('slug', $project->slug)->delete();

            $previousSlug = $project->getOriginal('slug');

            if (filled($previousSlug)) {
                ProjectRedirect::query()->updateOrCreate(['slug' => $previousSlug], ['project_id' => $project->getKey()]);
            }
        });
    }

    /**
     * @return HasMany<ProjectRedirect, $this>
     */
    public function redirects(): HasMany
    {
        return $this->hasMany(ProjectRedirect::class);
    }

    /**
     * @param  Builder<self>  $query
     */
    public function scopePublished(Builder $query): void
    {
        $query->where('is_published', true);
    }

    /**
     * Website order: position, then oldest first.
     *
     * @param  Builder<self>  $query
     */
    public function scopeOrdered(Builder $query): void
    {
        $query->orderBy('position')->orderBy('id');
    }

    /**
     * The project as the website's components expect it.
     *
     * @return array{slug: string, title: string, category: string, client: string, year: string, duration: string, image: string, video: string, summary: string, description: string, services: list<string>, gallery: list<string>}
     */
    public function toPublicArray(): array
    {
        return [
            'slug' => $this->slug,
            'title' => $this->title,
            'category' => (string) $this->category,
            'client' => (string) $this->client,
            'year' => (string) $this->year,
            'duration' => (string) $this->duration,
            'image' => (string) $this->image,
            'video' => (string) $this->video,
            'summary' => (string) $this->summary,
            'description' => (string) $this->description,
            'services' => array_values($this->services ?? []),
            'gallery' => array_values($this->gallery ?? []),
        ];
    }

    /**
     * The values for the admin form, one per field in config/projects.php.
     *
     * @return array<string, mixed>
     */
    public function toFormArray(): array
    {
        return [...$this->toPublicArray(), 'is_published' => $this->is_published];
    }
}
