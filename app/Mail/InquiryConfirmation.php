<?php

namespace App\Mail;

use App\Models\ProjectInquiry;
use App\Support\SiteContent;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Str;

/**
 * Tells a visitor their project inquiry arrived. Replying reaches the studio.
 *
 * Only the visitor's name (letters only) and the options they picked from the
 * studio's own lists are repeated, never their free text, so the form cannot be
 * used to send someone else a message through the studio's mailbox.
 */
class InquiryConfirmation extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * @param  string  $intro  The studio's message, one paragraph per blank-line-separated block.
     */
    public function __construct(
        public ProjectInquiry $inquiry,
        public string $intro,
        public ?string $studioAddress = null,
    ) {}

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'We received your project inquiry — '.app(SiteContent::class)->settings()['name'],
            replyTo: $this->studioAddress !== null ? [new Address($this->studioAddress)] : [],
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        $content = app(SiteContent::class);
        $options = $content->inquiryOptions();

        return new Content(
            markdown: 'mail.inquiries.confirmation',
            with: [
                'greetingName' => $this->greetingName(),
                'paragraphs' => $this->paragraphs(),
                'service' => $options['services'][$this->inquiry->service] ?? null,
                'budget' => $options['budgets'][$this->inquiry->budget] ?? null,
                'timeline' => $options['timelines'][$this->inquiry->timeline] ?? null,
                'studioName' => $content->settings()['name'],
                'websiteUrl' => route('home'),
            ],
        );
    }

    /**
     * The visitor's name with anything but letters, spaces, apostrophes and
     * hyphens removed, so it cannot carry a link or formatting.
     */
    public function greetingName(): string
    {
        $name = Str::of($this->inquiry->full_name)
            ->replaceMatches("/[^\\p{L}\\p{M}\\s'’-]+/u", ' ')
            ->squish()
            ->limit(60, '')
            ->trim()
            ->toString();

        return $name !== '' ? $name : 'there';
    }

    /**
     * @return list<string>
     */
    private function paragraphs(): array
    {
        return array_values(array_filter(array_map(
            fn (string $paragraph): string => Str::squish($paragraph),
            preg_split('/\R\s*\R/', $this->intro) ?: [],
        )));
    }
}
