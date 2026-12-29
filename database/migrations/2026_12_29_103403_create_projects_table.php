<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the projects table and move in the projects that were edited
     * inside the "Featured productions" section, or the sample projects.
     */
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 80)->unique();
            $table->string('title', 120);
            $table->string('category')->nullable();
            $table->string('client')->nullable();
            $table->string('year', 10)->nullable();
            $table->string('duration')->nullable();
            $table->string('image', 2048)->nullable();
            $table->string('video', 2048)->nullable();
            $table->text('summary')->nullable();
            $table->text('description')->nullable();
            $table->json('services')->nullable();
            $table->json('gallery')->nullable();
            $table->boolean('is_published')->default(true);
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();

            $table->index(['is_published', 'position']);
        });

        $this->importExistingProjects();
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('projects');
    }

    private function importExistingProjects(): void
    {
        $saved = Schema::hasTable('site_sections')
            ? json_decode((string) DB::table('site_sections')->where('key', 'featured_productions')->value('content'), true)
            : null;

        $projects = is_array($saved['projects'] ?? null) ? $saved['projects'] : config('projects.samples', []);
        $now = now();
        $usedSlugs = [];

        foreach (array_values($projects) as $position => $project) {
            $slug = (string) ($project['slug'] ?? '');

            if ($slug === '' || isset($usedSlugs[$slug]) || ($project['title'] ?? '') === '') {
                continue;
            }

            $usedSlugs[$slug] = true;

            DB::table('projects')->insert([
                'slug' => mb_substr($slug, 0, 80),
                'title' => mb_substr((string) $project['title'], 0, 120),
                'category' => ($project['category'] ?? '') ?: null,
                'client' => ($project['client'] ?? '') ?: null,
                'year' => mb_substr((string) ($project['year'] ?? ''), 0, 10) ?: null,
                'duration' => ($project['duration'] ?? '') ?: null,
                'image' => ($project['image'] ?? '') ?: null,
                'video' => ($project['video'] ?? '') ?: null,
                'summary' => ($project['summary'] ?? '') ?: null,
                'description' => ($project['description'] ?? '') ?: null,
                'services' => json_encode(array_values($project['services'] ?? [])),
                'gallery' => json_encode(array_values($project['gallery'] ?? [])),
                'is_published' => true,
                'position' => $position,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }
};
