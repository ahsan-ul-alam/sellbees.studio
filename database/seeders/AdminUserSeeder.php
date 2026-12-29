<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;
use RuntimeException;

use function Laravel\Prompts\password;
use function Laravel\Prompts\text;

/**
 * Creates the first admin panel account, once.
 *
 * Safe to run on every deploy: it does nothing as soon as any user exists,
 * never changes an existing account and never prints the password. The
 * account comes from ADMIN_EMAIL / ADMIN_PASSWORD (config/auth.php
 * "initial_admin"), or from prompts when run in a terminal without them.
 */
class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        if (User::query()->exists()) {
            $this->command?->info('An admin account already exists — nothing to seed. Use "php artisan studio:create-admin" to add one or reset a password.');

            return;
        }

        $account = $this->account();

        $validator = Validator::make($account, [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', Password::defaults()],
        ], [], ['email' => 'ADMIN_EMAIL', 'password' => 'ADMIN_PASSWORD', 'name' => 'ADMIN_NAME']);

        if ($validator->fails()) {
            throw new RuntimeException('The first admin account was not created: '.implode(' ', $validator->errors()->all()));
        }

        $user = User::query()->create([
            'name' => trim($account['name']),
            'email' => mb_strtolower(trim($account['email'])),
            'password' => $account['password'],
        ]);

        $this->command?->info("Admin account {$user->email} created. Sign in at ".route('admin.login').' — then remove ADMIN_PASSWORD from .env.');
    }

    /**
     * @return array{name: string, email: string, password: string}
     */
    private function account(): array
    {
        $config = config('auth.initial_admin');
        $account = [
            'name' => (string) ($config['name'] ?? '') ?: 'Admin',
            'email' => (string) ($config['email'] ?? ''),
            'password' => (string) ($config['password'] ?? ''),
        ];

        if ($account['email'] !== '' && $account['password'] !== '') {
            return $account;
        }

        if (! $this->canPrompt()) {
            throw new RuntimeException('No admin account exists yet. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env (then run "php artisan config:clear" if config is cached), or run "php artisan studio:create-admin".');
        }

        return [
            'name' => text(label: 'Admin name', default: $account['name'], required: true),
            'email' => $account['email'] ?: text(label: 'Admin email address', required: true),
            'password' => $account['password'] ?: password(label: 'Admin password (at least 10 characters, letters and numbers)', required: true),
        ];
    }

    /**
     * Only ask when someone is at a terminal, so a deploy script can never
     * hang waiting for input.
     */
    private function canPrompt(): bool
    {
        return $this->command !== null
            && ! $this->command->option('no-interaction')
            && defined('STDIN')
            && stream_isatty(STDIN);
    }
}
