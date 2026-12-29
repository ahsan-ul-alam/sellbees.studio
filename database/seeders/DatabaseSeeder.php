<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Production-safe seeding: "php artisan db:seed --force".
 *
 * Only the first admin account is seeded. Everything else the website and
 * admin panel need already exists without seeding: section content and
 * settings fall back to config/*.php defaults, and the sample projects are
 * added by the projects migration. No factories or fake data are used, so
 * this also works on a server installed with "composer install --no-dev".
 */
class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call(AdminUserSeeder::class);
    }
}
