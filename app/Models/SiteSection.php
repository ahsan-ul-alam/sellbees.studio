<?php

namespace App\Models;

use Database\Factories\SiteSectionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Saved state of one website section: whether it is shown, where it sits on
 * the page, and the content edited in the admin panel. Sections without a
 * row use the defaults from config/sections.php.
 *
 * @property string $key
 * @property int $position
 * @property bool $is_enabled
 * @property array<string, mixed>|null $content
 */
#[Fillable(['key', 'position', 'is_enabled', 'content'])]
class SiteSection extends Model
{
    /** @use HasFactory<SiteSectionFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'position' => 'integer',
            'is_enabled' => 'boolean',
            'content' => 'array',
        ];
    }
}
