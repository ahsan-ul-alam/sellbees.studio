<?php

/*
|--------------------------------------------------------------------------
| Projects
|--------------------------------------------------------------------------
|
| The fields of a project in the admin panel's Projects area (/admin/projects),
| using the same field types as config/sections.php. Projects are stored in
| the "projects" table; the samples below fill it on a fresh install and are
| clearly marked as samples so they get replaced.
|
*/

return [

    'fields' => [
        'title' => ['type' => 'text', 'label' => 'Title', 'rules' => ['required', 'max:120']],
        'slug' => ['type' => 'text', 'label' => 'Page address', 'rules' => ['required', 'alpha_dash', 'max:80'], 'help' => 'Used in the link: /work/your-address. Letters, numbers and dashes only.'],
        'category' => ['type' => 'text', 'label' => 'Category', 'help' => 'For example Brand Films, Commercials or Product Stories.'],
        'client' => ['type' => 'text', 'label' => 'Client'],
        'year' => ['type' => 'text', 'label' => 'Year', 'rules' => ['max:10']],
        'duration' => ['type' => 'text', 'label' => 'Format', 'help' => 'For example "2:30 brand film" or "30s & 60s spots".'],
        'image' => ['type' => 'image', 'label' => 'Key image', 'help' => 'The card and page cover. A landscape image works best.'],
        'video' => ['type' => 'youtube', 'label' => 'Project film', 'help' => 'Optional YouTube link, played in the quick look and on the project page.'],
        'summary' => ['type' => 'textarea', 'label' => 'Summary', 'rules' => ['max:500'], 'help' => 'One or two sentences shown on the card.'],
        'description' => ['type' => 'textarea', 'label' => 'Case study text', 'help' => 'The brief, the idea and the result, shown on the project page.'],
        'services' => ['type' => 'tags', 'label' => 'Services provided', 'max' => 12],
        'gallery' => ['type' => 'images', 'label' => 'Gallery', 'max' => 12],
        'is_published' => ['type' => 'toggle', 'label' => 'Show on the website', 'help' => 'Hidden projects stay here but are left off the site and their page returns "not found".'],
    ],

    'samples' => [
        ['slug' => 'the-long-road', 'category' => 'Brand Films', 'title' => 'The Long Road', 'client' => 'Sample project — client name here', 'year' => '2026', 'duration' => '2:30 brand film', 'image' => 'work-brand-road', 'video' => '', 'summary' => 'A sweeping brand film about persistence, shot across open highways and mountain passes.', 'description' => 'This is a sample case study. Use it to describe the brief, the creative idea and the outcome. For a brand film, explain the story you set out to tell, how the audience was meant to feel, and how the film was rolled out across channels.', 'services' => ['Creative Direction', 'Brand Film', 'Aerial Cinematography', 'Color Grading'], 'gallery' => ['work-brand-peaks', 'work-brand-night']],
        ['slug' => 'after-hours', 'category' => 'Commercials', 'title' => 'After Hours', 'client' => 'Sample project — client name here', 'year' => '2026', 'duration' => '30s & 60s spots', 'image' => 'work-commercial-garage', 'video' => '', 'summary' => 'A low-light automotive commercial built around shadow, reflection and engine sound.', 'description' => 'This is a sample case study. Use it to describe the campaign objective, the production scale and the results. For a commercial, outline the concept, the shoot logistics, the cut-downs delivered and where the spots aired.', 'services' => ['Commercial Production', 'Lighting Design', 'Drone Unit', 'Sound Design'], 'gallery' => ['work-commercial-drone', 'work-commercial-reels', 'work-commercial-screen']],
        ['slug' => 'form-in-motion', 'category' => 'Product Stories', 'title' => 'Form in Motion', 'client' => 'Sample project — client name here', 'year' => '2025', 'duration' => 'Photo + 15s loops', 'image' => 'work-product-sneaker', 'video' => '', 'summary' => 'Studio product photography and motion loops designed for launch campaigns and e-commerce.', 'description' => 'This is a sample case study. Use it to describe the product, the visual language and the deliverables. For a product story, list the stills, loops and formats produced for web, social and paid media.', 'services' => ['Product Photography', 'Product Video', 'Set Design', 'Retouching'], 'gallery' => ['work-product-watch', 'work-product-sunglasses', 'work-product-instant']],
    ],

];
