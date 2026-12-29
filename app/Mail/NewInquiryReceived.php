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

/**
 * Tells the studio about a new project inquiry. Replying answers the client.
 */
class NewInquiryReceived extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public ProjectInquiry $inquiry) {}

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "New project inquiry from {$this->inquiry->full_name}",
            replyTo: [new Address($this->inquiry->email, $this->inquiry->full_name)],
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        $options = app(SiteContent::class)->inquiryOptions();

        return new Content(
            markdown: 'mail.inquiries.new',
            with: [
                'service' => $options['services'][$this->inquiry->service] ?? $this->inquiry->service,
                'budget' => $options['budgets'][$this->inquiry->budget] ?? $this->inquiry->budget,
                'timeline' => $options['timelines'][$this->inquiry->timeline] ?? $this->inquiry->timeline,
                'adminUrl' => route('admin.inquiries.show', $this->inquiry),
            ],
        );
    }
}
