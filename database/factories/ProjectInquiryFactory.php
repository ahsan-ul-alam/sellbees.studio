<?php

namespace Database\Factories;

use App\Models\ProjectInquiry;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProjectInquiry>
 */
class ProjectInquiryFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'full_name' => fake()->name(),
            'email' => fake()->safeEmail(),
            'phone' => fake()->phoneNumber(),
            'company' => fake()->company(),
            'service' => fake()->randomElement(array_column(config('sections.contact.fields.services.default'), 'key')),
            'budget' => fake()->randomElement(array_column(config('sections.contact.fields.budgets.default'), 'key')),
            'timeline' => fake()->randomElement(array_column(config('sections.contact.fields.timelines.default'), 'key')),
            'description' => fake()->paragraph(4),
            'reference_url' => fake()->url(),
            'ip_address' => fake()->ipv4(),
        ];
    }
}
