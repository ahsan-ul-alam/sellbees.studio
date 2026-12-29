<?php

/*
|--------------------------------------------------------------------------
| Media Library
|--------------------------------------------------------------------------
|
| Photos and videos are normally changed in the admin panel (/admin): every
| image field there accepts an ImgBB or Cloudinary link, and every video
| field a YouTube link.
|
| The names below are the built-in placeholder images the sections start
| with (files in public/images/studio). Pasting a hosted link next to a name
| here swaps that placeholder everywhere it is used.
|
| Photos accept:
|   - ImgBB direct links:   https://i.ibb.co/AbC123/photo.jpg
|     (use the "Direct link", not the https://ibb.co/... viewer page)
|   - Cloudinary links:     https://res.cloudinary.com/<cloud>/image/upload/v1/folder/photo.jpg
|   - Cloudinary IDs:       cloudinary:folder/photo   (needs CLOUDINARY_CLOUD_NAME)
|
| Cloudinary photos are resized and served as WebP/AVIF automatically.
| ImgBB photos are served exactly as uploaded, so upload them around
| 1600px wide.
|
*/

return [

    /*
    | Cloudinary account. Normally set in the admin panel (Cloudinary page),
    | which overrides these. The API key and secret are needed only to
    | upload images from the admin panel.
    */
    'cloudinary_cloud_name' => env('CLOUDINARY_CLOUD_NAME'),
    'cloudinary_api_key' => env('CLOUDINARY_API_KEY'),
    'cloudinary_api_secret' => env('CLOUDINARY_API_SECRET'),
    'cloudinary_folder' => env('CLOUDINARY_FOLDER', 'sellbees-studio'),

    /*
    | 3D model for the hero camera. Leave empty to use the built-in cinema
    | camera and hand. To use your own (e.g. a licensed camera model), point
    | this at an uncompressed .glb file: a path such as /models/camera.glb in
    | public/, or a URL whose host allows cross-origin requests.
    */
    'hero_camera_model' => env('STUDIO_HERO_CAMERA_MODEL_URL'),

    'images' => [
        // Hero
        'hero-studio-shoot' => null,

        // Studio introduction collage
        'intro-clapper-location' => null,
        'intro-cinema-lens' => null,
        'intro-photo-studio' => null,
        'intro-slate-closeup' => null,
        'intro-street-photographer' => null,
        'intro-camera-bw' => null,

        // What we do (services)
        'service-commercial' => null,
        'service-brand' => null,
        'service-product' => null,
        'service-corporate' => null,
        'service-event' => null,
        'service-podcast' => null,
        'service-documentary' => null,
        'service-post' => null,

        // Featured productions and their galleries
        'work-brand-road' => null,
        'work-brand-peaks' => null,
        'work-brand-night' => null,
        'work-commercial-garage' => null,
        'work-commercial-drone' => null,
        'work-commercial-screen' => null,
        'work-commercial-reels' => null,
        'work-product-sneaker' => null,
        'work-product-sunglasses' => null,
        'work-product-instant' => null,
        'work-product-watch' => null,

        // Production process
        'process-discovery' => null,
        'process-direction' => null,
        'process-production' => null,
        'process-post' => null,
        'process-delivery' => null,

        // Creative network portraits
        'portrait-01' => null,
        'portrait-02' => null,
        'portrait-03' => null,
        'portrait-04' => null,
        'portrait-05' => null,
        'portrait-06' => null,
        'portrait-07' => null,
        'portrait-08' => null,
        'portrait-09' => null,
        'portrait-10' => null,
        'portrait-11' => null,
        'portrait-12' => null,
        'portrait-13' => null,

        // Testimonials
        'testimonial-video' => null,

        // Expertise grid
        'expertise-commercial' => null,
        'expertise-product' => null,
        'expertise-brand' => null,
        'expertise-podcast' => null,
        'expertise-corporate' => null,
        'expertise-event' => null,
        'expertise-documentary' => null,
        'expertise-social' => null,

        // Backgrounds and showreel placeholder frames
        'contact-cinema' => null,
        'cta-projector' => null,
        'reel-film-strip' => null,
        'reel-drone' => null,
        'reel-wedding' => null,
        'reel-lens-neon' => null,
    ],

];
