<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ResetPasswordRequest;
use App\Http\Requests\Admin\SendPasswordResetLinkRequest;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * "Forgot password?" for the admin panel: email a single-use link, then let
 * its holder choose a new password.
 */
class PasswordResetController extends Controller
{
    /**
     * Shown whether or not the email has an account, so the form cannot be
     * used to find out who the admins are.
     */
    public const string LINK_SENT_MESSAGE = 'If that email belongs to an admin account, a reset link is on its way. It works for 60 minutes — check your spam folder too.';

    public const string INVALID_LINK_MESSAGE = 'This reset link is invalid or has expired. Ask for a new one below.';

    public function create(): Response
    {
        return Inertia::render('Admin/ForgotPassword');
    }

    public function store(SendPasswordResetLinkRequest $request): RedirectResponse
    {
        try {
            Password::sendResetLink($request->safe()->only('email'));
        } catch (Throwable $exception) {
            report($exception);
        }

        return Inertia::flash('success', self::LINK_SENT_MESSAGE)->back();
    }

    public function edit(Request $request, string $token): Response
    {
        return Inertia::render('Admin/ResetPassword', [
            'token' => $token,
            'email' => (string) $request->query('email', ''),
        ]);
    }

    public function update(ResetPasswordRequest $request): RedirectResponse
    {
        $status = Password::reset(
            $request->safe()->only('email', 'password', 'token'),
            function (User $user, string $password): void {
                $user->changePassword($password);

                event(new PasswordReset($user));
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            return back()->withErrors(['email' => self::INVALID_LINK_MESSAGE])->onlyInput('email');
        }

        Inertia::flash('success', 'Your password has been changed. Sign in with the new one.');

        return redirect()->route('admin.login');
    }
}
