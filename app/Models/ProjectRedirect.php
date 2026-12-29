<?php

namespace App\Models;

use Database\Factories\ProjectRedirectFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A project's former page address: /work/{slug} answers with a permanent
 * redirect to the project's current address.
 */
#[Fillable(['project_id', 'slug'])]
class ProjectRedirect extends Model
{
    /** @use HasFactory<ProjectRedirectFactory> */
    use HasFactory;

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
