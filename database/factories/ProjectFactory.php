<?php

namespace Database\Factories;

use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Project>
 */
class ProjectFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = fake()->unique()->words(3, true);

        return [
            'slug' => str($title)->slug()->toString(),
            'title' => str($title)->title()->toString(),
            'category' => fake()->randomElement(['Brand Films', 'Commercials', 'Product Stories', 'Documentary']),
            'client' => fake()->company(),
            'year' => (string) fake()->numberBetween(2020, 2026),
            'duration' => '60s spot',
            'image' => 'https://res.cloudinary.com/demo/image/upload/v1/studio/'.fake()->slug(2).'.jpg',
            'video' => '',
            'summary' => fake()->sentence(14),
            'description' => fake()->paragraph(4),
            'services' => ['Creative Direction', 'Production'],
            'gallery' => [],
            'is_published' => true,
            'position' => 0,
        ];
    }

    /**
     * A project hidden from the website.
     */
    public function hidden(): static
    {
        return $this->state(fn (array $attributes) => ['is_published' => false]);
    }
}
