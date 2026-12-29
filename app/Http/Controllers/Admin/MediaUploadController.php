<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UploadImageRequest;
use App\Support\Cloudinary;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class MediaUploadController extends Controller
{
    /**
     * Upload an image from an admin image field. It goes to Cloudinary when
     * the account is set up, otherwise to the site's own public storage.
     * Responds with the value to put in the field.
     */
    public function __invoke(UploadImageRequest $request, Cloudinary $cloudinary): JsonResponse
    {
        $file = $request->file('file');

        if (! $cloudinary->canUpload()) {
            $extension = strtolower((string) $file->guessExtension());

            if (! in_array($extension, UploadImageRequest::EXTENSIONS, true)) {
                throw ValidationException::withMessages(['file' => 'That file is not a supported image.']);
            }

            $path = $file->storeAs('uploads', Str::random(40).'.'.$extension, 'public');

            return response()->json(['url' => '/storage/'.$path, 'storedIn' => 'local'], 201);
        }

        try {
            $url = $cloudinary->upload($file);
        } catch (RuntimeException $exception) {
            report($exception);

            throw ValidationException::withMessages(['file' => $exception->getMessage()]);
        }

        return response()->json(['url' => $url, 'storedIn' => 'cloudinary'], 201);
    }
}
