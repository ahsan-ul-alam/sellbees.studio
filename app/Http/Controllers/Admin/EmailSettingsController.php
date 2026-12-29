<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateEmailSettingsRequest;
use App\Mail\TestEmail;
use App\Support\MailSettings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class EmailSettingsController extends Controller
{
    /**
     * The email settings form. The SMTP password is never sent back to the
     * browser, only whether one is saved.
     */
    public function edit(Request $request, MailSettings $mail): Response
    {
        $settings = $mail->settings();

        return Inertia::render('Admin/Email', [
            'settings' => [
                'notify' => $settings['notify'],
                'recipients' => $settings['recipients'] === [] ? (string) $request->user()->email : implode(', ', $settings['recipients']),
                'host' => $settings['host'],
                'port' => $settings['port'],
                'encryption' => $settings['encryption'],
                'username' => $settings['username'],
                'hasPassword' => $settings['password'] !== '',
                'fromAddress' => $settings['from_address'],
                'fromName' => $settings['from_name'],
                'confirmVisitors' => $settings['confirm_visitors'],
                'confirmationMessage' => $settings['confirmation_message'],
                'defaultConfirmationMessage' => $settings['confirmation_message'] === '' ? $mail->confirmationMessage() : '',
            ],
            'status' => [
                'isSaved' => $mail->isSaved(),
                'hasSmtp' => $mail->hasSmtp(),
                'notifies' => $mail->notifiesInquiries(),
                'confirms' => $mail->confirmsInquiries(),
            ],
        ]);
    }

    public function update(UpdateEmailSettingsRequest $request, MailSettings $mail): RedirectResponse
    {
        $mail->save($request->validated());

        return Inertia::flash('success', $mail->notifiesInquiries()
            ? 'Email settings saved. New inquiries will be emailed to you — send a test email to check.'
            : 'Email settings saved.')->back();
    }

    /**
     * Send a test email through the saved SMTP account, to the inquiry
     * recipients or, when there are none, to the signed-in admin.
     */
    public function test(Request $request, MailSettings $mail): RedirectResponse
    {
        if (! $mail->hasSmtp()) {
            return back()->withErrors(['connection' => 'Save your SMTP server and sender email first.']);
        }

        $recipients = $mail->settings()['recipients'] ?: [$request->user()->email];

        try {
            $mail->send(new TestEmail, $recipients);
        } catch (Throwable $exception) {
            report($exception);

            return back()->withErrors(['connection' => 'The test email could not be sent: '.Str::limit($exception->getMessage(), 300)]);
        }

        return Inertia::flash('success', 'Test email sent to '.implode(', ', $recipients).'. Check the inbox (and spam folder).')->back();
    }

    public function destroy(MailSettings $mail): RedirectResponse
    {
        $mail->forget();

        return Inertia::flash('success', 'Email settings removed. New inquiries will only appear in the dashboard.')->back();
    }
}
