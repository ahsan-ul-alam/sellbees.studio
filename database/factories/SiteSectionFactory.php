<?php

namespace Database\Factories;

use App\Models\SiteSection;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SiteSection>
 */
class SiteSectionFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'key' => fake()->randomElement(array_keys(config('sections'))),
            'position' => fake()->numberBetween(0, 20),
            'is_enabled' => true,
            'content' => null,
        ];
    }

    /**
     * A section that is switched off.
     */
    public function disabled(): static
    {
        return $this->state(fn (array $attributes) => ['is_enabled' => false]);
    }
}
