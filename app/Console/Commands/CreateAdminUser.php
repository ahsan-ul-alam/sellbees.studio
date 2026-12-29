<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

use function Laravel\Prompts\password;
use function Laravel\Prompts\text;

#[Signature('studio:create-admin {email? : Email address to sign in with} {--name= : Display name} {--password= : Password (prompted for when omitted)}')]
#[Description('Create an admin panel user, or reset the password of an existing one')]
class CreateAdminUser extends Command
{
    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $email = $this->argument('email') ?? text(label: 'Email address', required: true);
        $name = $this->option('name') ?? text(label: 'Name', default: 'Admin', required: true);
        $password = $this->option('password') ?? password(label: 'Password (at least 10 characters)', required: true);

        $validator = Validator::make(
            ['email' => $email, 'name' => $name, 'password' => $password],
            [
                'email' => ['required', 'email', 'max:255'],
                'name' => ['required', 'string', 'max:255'],
                'password' => ['required', 'string', Password::defaults()],
            ],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->components->error($error);
            }

            return self::FAILURE;
        }

        $user = User::query()->updateOrCreate(
            ['email' => mb_strtolower($email)],
            ['name' => $name, 'password' => $password],
        );

        $this->components->info($user->wasRecentlyCreated
            ? "Admin user {$user->email} created. Sign in at ".route('admin.login')
            : "Password updated for {$user->email}.");

        return self::SUCCESS;
    }
}
