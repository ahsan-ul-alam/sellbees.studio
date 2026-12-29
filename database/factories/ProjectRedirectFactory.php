<?php

namespace Database\Factories;

use App\Models\Project;
use App\Models\ProjectRedirect;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProjectRedirect>
 */
class ProjectRedirectFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'slug' => fake()->unique()->slug(3),
        ];
    }
}
