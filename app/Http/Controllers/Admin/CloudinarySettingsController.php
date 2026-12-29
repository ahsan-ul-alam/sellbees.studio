<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateCloudinarySettingsRequest;
use App\Support\Cloudinary;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class CloudinarySettingsController extends Controller
{
    /**
     * The Cloudinary settings form. The API secret is never sent back to
     * the browser, only whether one is saved.
     */
    public function edit(Cloudinary $cloudinary): Response
    {
        $credentials = $cloudinary->credentials();

        return Inertia::render('Admin/Cloudinary', [
            'settings' => [
                'cloudName' => $credentials['cloud_name'],
                'apiKey' => $credentials['api_key'],
                'folder' => $credentials['folder'],
                'hasSecret' => $credentials['api_secret'] !== '',
            ],
            'status' => [
                'canUpload' => $cloudinary->canUpload(),
                'savedInAdmin' => $cloudinary->isSavedInAdmin(),
            ],
        ]);
    }

    /**
     * Save the credentials, then check them against Cloudinary.
     */
    public function update(UpdateCloudinarySettingsRequest $request, Cloudinary $cloudinary): RedirectResponse
    {
        $cloudinary->save($request->validated());
        $check = $cloudinary->ping();

        if (! $check['ok']) {
            return back()->withErrors(['connection' => 'Saved, but the connection check failed: '.$check['message']]);
        }

        return Inertia::flash('success', 'Saved. '.$check['message'])->back();
    }

    /**
     * Check the saved credentials against Cloudinary.
     */
    public function test(Cloudinary $cloudinary): RedirectResponse
    {
        $check = $cloudinary->ping();

        if (! $check['ok']) {
            return back()->withErrors(['connection' => $check['message']]);
        }

        return Inertia::flash('success', $check['message'])->back();
    }

    /**
     * Remove the credentials saved in the admin panel. Images already on
     * Cloudinary keep working: their links don't depend on these settings.
     */
    public function destroy(Cloudinary $cloudinary): RedirectResponse
    {
        $cloudinary->forget();

        return Inertia::flash('success', 'Cloudinary settings removed. New uploads are stored on this website.')->back();
    }
}
