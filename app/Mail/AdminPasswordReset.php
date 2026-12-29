<?php

namespace App\Mail;

use App\Support\SiteContent;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * The link an admin follows to choose a new password.
 */
class AdminPasswordReset extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public string $resetUrl) {}

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Reset your admin password — '.app(SiteContent::class)->settings()['name'],
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            markdown: 'mail.admin.password-reset',
            with: [
                'expiresInMinutes' => (int) config('auth.passwords.'.config('auth.defaults.passwords').'.expire', 60),
            ],
        );
    }
}
