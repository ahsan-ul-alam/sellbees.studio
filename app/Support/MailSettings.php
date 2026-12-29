<?php

namespace App\Support;

use App\Mail\AdminPasswordReset;
use App\Mail\InquiryConfirmation;
use App\Mail\NewInquiryReceived;
use App\Models\ProjectInquiry;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Contracts\Mail\Mailer;
use Illuminate\Mail\Mailable;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Throwable;

use function Illuminate\Support\defer;

/**
 * The studio's outgoing email: SMTP account and inquiry notification
 * settings saved (encrypted) in the admin panel, and the mailer built
 * from them.
 */
class MailSettings
{
    public const string SETTING_KEY = 'mail';

    public const string MAILER = 'studio';

    public const array ENCRYPTIONS = ['tls', 'ssl', 'none'];

    public const string DEFAULT_CONFIRMATION_MESSAGE = 'Thank you — your project inquiry has been received. We will be in touch soon.';

    /**
     * At most this many confirmation emails go to one address per hour, so the
     * form cannot be used to flood someone's inbox.
     */
    public const int CONFIRMATIONS_PER_ADDRESS_PER_HOUR = 2;

    private const int TIMEOUT_SECONDS = 20;

    /**
     * @var array{notify: bool, recipients: list<string>, host: string, port: int, encryption: string, username: string, password: string, from_address: string, from_name: string, confirm_visitors: bool, confirmation_message: string}|null
     */
    private ?array $settings = null;

    /**
     * @return array{notify: bool, recipients: list<string>, host: string, port: int, encryption: string, username: string, password: string, from_address: string, from_name: string, confirm_visitors: bool, confirmation_message: string}
     */
    public function settings(): array
    {
        if ($this->settings !== null) {
            return $this->settings;
        }

        $saved = Setting::query()->where('key', self::SETTING_KEY)->first()?->value ?? [];

        return $this->settings = [
            'notify' => (bool) ($saved['notify'] ?? false),
            'recipients' => array_values($saved['recipients'] ?? []),
            'host' => (string) ($saved['host'] ?? ''),
            'port' => (int) ($saved['port'] ?? 587),
            'encryption' => (string) ($saved['encryption'] ?? 'tls'),
            'username' => (string) ($saved['username'] ?? ''),
            'password' => (string) ($saved['password'] ?? ''),
            'from_address' => (string) ($saved['from_address'] ?? ''),
            'from_name' => (string) ($saved['from_name'] ?? ''),
            'confirm_visitors' => (bool) ($saved['confirm_visitors'] ?? false),
            'confirmation_message' => (string) ($saved['confirmation_message'] ?? ''),
        ];
    }

    /**
     * Whether an SMTP server and a sender address are set.
     */
    public function hasSmtp(): bool
    {
        $settings = $this->settings();

        return $settings['host'] !== '' && $settings['from_address'] !== '';
    }

    /**
     * Whether new inquiries will be emailed.
     */
    public function notifiesInquiries(): bool
    {
        $settings = $this->settings();

        return $settings['notify'] && $settings['recipients'] !== [] && $this->hasSmtp();
    }

    /**
     * Whether visitors get an email confirming their inquiry arrived.
     */
    public function confirmsInquiries(): bool
    {
        return $this->settings()['confirm_visitors'] && $this->hasSmtp();
    }

    /**
     * The message at the top of the visitor's confirmation email: the saved
     * one, or the thank-you message shown on the contact form.
     */
    public function confirmationMessage(): string
    {
        $saved = $this->settings()['confirmation_message'];

        if ($saved !== '') {
            return $saved;
        }

        $successMessage = (string) (app(SiteContent::class)->content('contact')['success_message'] ?? '');

        return $successMessage !== '' ? $successMessage : self::DEFAULT_CONFIRMATION_MESSAGE;
    }

    public function isSaved(): bool
    {
        return Setting::query()->where('key', self::SETTING_KEY)->exists();
    }

    /**
     * Save settings from the admin panel. An empty password keeps the saved one.
     *
     * @param  array{notify?: bool, recipients: list<string>, host: string, port: int|string, encryption: string, username?: string|null, password?: string|null, from_address: string, from_name?: string|null, confirm_visitors?: bool, confirmation_message?: string|null}  $values
     */
    public function save(array $values): void
    {
        $password = ($values['password'] ?? '') !== '' ? $values['password'] : $this->settings()['password'];

        Setting::query()->updateOrCreate(['key' => self::SETTING_KEY], ['value' => [
            'notify' => (bool) ($values['notify'] ?? false),
            'recipients' => array_values(array_unique(array_map('mb_strtolower', $values['recipients']))),
            'host' => $values['host'],
            'port' => (int) $values['port'],
            'encryption' => $values['encryption'],
            'username' => (string) ($values['username'] ?? ''),
            'password' => (string) $password,
            'from_address' => $values['from_address'],
            'from_name' => (string) ($values['from_name'] ?? ''),
            'confirm_visitors' => (bool) ($values['confirm_visitors'] ?? false),
            'confirmation_message' => trim((string) ($values['confirmation_message'] ?? '')),
        ]]);

        $this->settings = null;
    }

    public function forget(): void
    {
        Setting::query()->where('key', self::SETTING_KEY)->delete();

        $this->settings = null;
    }

    /**
     * A mailer using the saved SMTP account.
     */
    public function mailer(): Mailer
    {
        $settings = $this->settings();

        config(['mail.mailers.'.self::MAILER => [
            'transport' => 'smtp',
            'scheme' => $settings['encryption'] === 'ssl' ? 'smtps' : 'smtp',
            'host' => $settings['host'],
            'port' => $settings['port'],
            'username' => $settings['username'] ?: null,
            'password' => $settings['password'] ?: null,
            'timeout' => self::TIMEOUT_SECONDS,
            'require_tls' => $settings['encryption'] === 'tls' ? 'true' : 'false',
            'auto_tls' => $settings['encryption'] === 'none' ? 'false' : 'true',
        ]]);

        Mail::purge(self::MAILER);

        return Mail::mailer(self::MAILER);
    }

    /**
     * Send a message through the saved SMTP account, from the saved sender.
     *
     * @param  list<string>  $recipients
     */
    public function send(Mailable $mailable, array $recipients): void
    {
        $settings = $this->settings();

        $mailable->from($settings['from_address'], $settings['from_name'] ?: app(SiteContent::class)->settings()['name']);

        $this->mailer()->to($recipients)->send($mailable);
    }

    /**
     * Email a new inquiry to the studio once the visitor's response has been
     * sent, so a slow or failing mail server never holds up the form.
     */
    public function notifyAboutInquiry(ProjectInquiry $inquiry): void
    {
        if (! $this->notifiesInquiries()) {
            return;
        }

        $recipients = $this->settings()['recipients'];

        defer(function () use ($inquiry, $recipients): void {
            try {
                $this->send(new NewInquiryReceived($inquiry), $recipients);
            } catch (Throwable $exception) {
                report($exception);
            }
        });
    }

    /**
     * Email an admin their password reset link, through the saved SMTP account
     * or, before one is set up, the mailer in .env. It is sent after the
     * response so the reply takes as long whether or not the account exists,
     * and a mail failure is logged instead of telling the visitor anything.
     */
    public function sendPasswordResetLink(User $user, #[\SensitiveParameter] string $resetUrl): void
    {
        $mailable = new AdminPasswordReset($resetUrl);

        defer(function () use ($user, $mailable): void {
            try {
                if ($this->hasSmtp()) {
                    $this->send($mailable, [$user->email]);
                } else {
                    Mail::to($user->email)->send($mailable);
                }
            } catch (Throwable $exception) {
                report($exception);
            }
        });
    }

    /**
     * Email the visitor that their inquiry arrived, after their response has
     * been sent. Replies go to the studio's first inquiry recipient, or to the
     * sender address when there is none.
     */
    public function confirmInquiry(ProjectInquiry $inquiry): void
    {
        if (! $this->confirmsInquiries()) {
            return;
        }

        $limiterKey = 'inquiry-confirmation:'.hash('sha256', mb_strtolower($inquiry->email));

        if (RateLimiter::tooManyAttempts($limiterKey, self::CONFIRMATIONS_PER_ADDRESS_PER_HOUR)) {
            return;
        }

        RateLimiter::hit($limiterKey, 3600);

        $settings = $this->settings();
        $mailable = new InquiryConfirmation($inquiry, $this->confirmationMessage(), $settings['recipients'][0] ?? $settings['from_address']);

        defer(function () use ($inquiry, $mailable): void {
            try {
                $this->send($mailable, [$inquiry->email]);
            } catch (Throwable $exception) {
                report($exception);
            }
        });
    }
}
