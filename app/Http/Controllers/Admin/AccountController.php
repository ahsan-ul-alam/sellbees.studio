<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateAccountRequest;
use App\Http\Requests\Admin\UpdatePasswordRequest;
use App\Support\MailSettings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    /**
     * The signed-in admin's name, sign-in email and password.
     */
    public function edit(Request $request, MailSettings $mail): Response
    {
        return Inertia::render('Admin/Account', [
            'account' => [
                'name' => $request->user()->name,
                'email' => $request->user()->email,
            ],
            'resetEmailsWork' => $mail->hasSmtp(),
        ]);
    }

    public function update(UpdateAccountRequest $request): RedirectResponse
    {
        $request->user()->update($request->safe()->only(['name', 'email']));

        return Inertia::flash('success', 'Account details saved.')->back();
    }

    /**
     * Change the password and sign out every other browser.
     */
    public function updatePassword(UpdatePasswordRequest $request): RedirectResponse
    {
        $request->user()->changePassword($request->validated('password'), $request->session()->getId());

        $request->session()->regenerate();

        return Inertia::flash('success', 'Password changed. Other browsers signed in to this account have been signed out.')->back();
    }
}
