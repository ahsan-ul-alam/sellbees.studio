<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreProjectInquiryRequest;
use App\Models\ProjectInquiry;
use App\Support\MailSettings;
use App\Support\SiteContent;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class ProjectInquiryController extends Controller
{
    /**
     * Store a new project inquiry submitted from the contact section.
     */
    public function store(StoreProjectInquiryRequest $request, SiteContent $content, MailSettings $mail): RedirectResponse
    {
        $inquiry = ProjectInquiry::create([
            ...$request->validated(),
            'ip_address' => $request->ip(),
        ]);

        $mail->notifyAboutInquiry($inquiry);
        $mail->confirmInquiry($inquiry);

        $message = $content->content('contact')['success_message'] ?? '';

        return Inertia::flash(
            'success',
            $message !== '' ? $message : 'Thank you — your project inquiry has been received.',
        )->back();
    }
}
