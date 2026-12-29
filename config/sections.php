<?php

/*
|--------------------------------------------------------------------------
| Website Sections
|--------------------------------------------------------------------------
|
| Every section of the website, in its default order, with the fields the
| admin panel (/admin) can edit and the content used until someone edits
| it. Saved changes live in the "site_sections" table and override these
| defaults field by field, so new fields added here appear automatically.
|
| Field types:
|   text, textarea   Plain text (textarea allows line breaks).
|   link             A URL or an on-page anchor such as "#contact".
|   image            A built-in image name (see config/media.php), an ImgBB
|                    direct link, a Cloudinary link or "cloudinary:folder/id".
|   youtube          A YouTube link.
|   toggle           On / off.
|   number           A number.
|   tags             A list of short texts.
|   images           A list of images.
|   list             Repeating items, each with its own "fields".
|
| "site" holds studio-wide settings: it is always on and has no position.
| Sections with an "anchor" can appear in the menu through "nav_label".
|
*/

$text = fn (string $label, ?string $default = '', array $extra = []): array => ['type' => 'text', 'label' => $label, 'default' => $default, ...$extra];
$textarea = fn (string $label, ?string $default = '', array $extra = []): array => ['type' => 'textarea', 'label' => $label, 'default' => $default, ...$extra];
$link = fn (string $label, ?string $default = '', array $extra = []): array => ['type' => 'link', 'label' => $label, 'default' => $default, ...$extra];
$image = fn (string $label, ?string $default = '', array $extra = []): array => ['type' => 'image', 'label' => $label, 'default' => $default, ...$extra];
$youtube = fn (string $label, ?string $default = '', array $extra = []): array => ['type' => 'youtube', 'label' => $label, 'default' => $default, ...$extra];
$toggle = fn (string $label, bool $default = true, array $extra = []): array => ['type' => 'toggle', 'label' => $label, 'default' => $default, ...$extra];
$number = fn (string $label, int|float|null $default = 0, array $extra = []): array => ['type' => 'number', 'label' => $label, 'default' => $default, ...$extra];
$tags = fn (string $label, array $default = [], array $extra = []): array => ['type' => 'tags', 'label' => $label, 'default' => $default, ...$extra];
$images = fn (string $label, array $default = [], array $extra = []): array => ['type' => 'images', 'label' => $label, 'default' => $default, ...$extra];
$list = fn (string $label, string $itemLabel, array $fields, array $default = [], array $extra = []): array => [
    'type' => 'list',
    'label' => $label,
    'item_label' => $itemLabel,
    'fields' => $fields,
    'default' => $default,
    ...$extra,
];

$heading = fn (string $eyebrow, string $title, string $highlight = '', string $intro = ''): array => [
    'eyebrow' => $text('Eyebrow label', $eyebrow),
    'title' => $text('Headline', $title),
    'highlight' => $text('Headline — red second line', $highlight),
    'intro' => $textarea('Intro text', $intro),
];

$nav = fn (string $default = ''): array => [
    'nav_label' => $text('Menu label', $default, ['help' => 'Shown in the top menu and footer. Leave empty to keep this section out of the menu.']),
];

$optionKey = ['rules' => ['required', 'alpha_dash', 'max:40', 'distinct'], 'help' => 'Saved with each inquiry. Letters, numbers and dashes only.'];

return [

    'site' => [
        'label' => 'Site settings',
        'description' => 'Studio name, contact details, social links and menu buttons used across every page.',
        'locked' => true,
        'fields' => [
            'name' => $text('Studio name', env('STUDIO_NAME', 'Sellbees Studio'), ['rules' => ['required']]),
            'logo' => $image('Logo', '', ['help' => 'Upload your logo, or paste an ImgBB or Cloudinary link or a file in the public folder such as /logo-dark.png. Use a PNG with a transparent background and light lettering, since the site is dark. Leave empty to use /logo-dark.png.']),
            'tagline' => $text('Tagline', 'Creative Production Studio'),
            'description' => $textarea('Short description', 'A creative production studio crafting commercials, brand films, product stories and documentaries for brands, organizations and individuals.', ['help' => 'Used in the footer and for search engines and social previews.']),
            'email' => $text('Email', env('STUDIO_EMAIL', 'hello@studio.example')),
            'phone' => $text('Phone', env('STUDIO_PHONE', '+00 000 000 0000')),
            'location' => $text('Location', env('STUDIO_LOCATION', 'Your City, Country')),
            'hours' => $text('Opening hours', 'Mon – Fri, 09:00 – 18:00'),
            'socials' => $list('Social links', 'label', [
                'label' => $text('Label'),
                'url' => $link('URL'),
            ], [
                ['label' => 'Instagram', 'url' => env('STUDIO_INSTAGRAM_URL', '#')],
                ['label' => 'YouTube', 'url' => env('STUDIO_YOUTUBE_URL', '#')],
                ['label' => 'Vimeo', 'url' => env('STUDIO_VIMEO_URL', '#')],
                ['label' => 'LinkedIn', 'url' => env('STUDIO_LINKEDIN_URL', '#')],
            ], ['max' => 12]),
            'home_label' => $text('Menu label for the top of the page', 'Home'),
            'cta_label' => $text('Header button label', 'Start a project'),
            'cta_link' => $link('Header button link', '#contact'),
            'footer_cta_label' => $text('Footer button label', 'Start your project'),

            'favicon' => $image('Favicon (browser tab icon)', '', ['group' => 'Search & social sharing', 'help' => 'A square PNG, at least 512 × 512 px, ideally on a solid background. Leave empty to use the Sellbees mark from your logo.']),
            'share_image' => $image('Social share image', '', ['help' => 'Shown when a link to the site is shared on WhatsApp, Facebook, LinkedIn, X and Slack. Use 1200 × 630 px. Leave empty to use the hero showreel image. Project pages use their own key frame.']),
            'seo_title' => $text('Search title', '', ['rules' => ['max:70'], 'help' => 'The home page title in Google results and browser tabs, up to about 60 characters. Leave empty to use "Studio name — Tagline".']),
            'seo_description' => $textarea('Search description', '', ['rules' => ['max:300'], 'help' => 'The snippet under the title in Google results and link previews, ideally 120–160 characters. Leave empty to use the short description above.']),
            'twitter_handle' => $text('X (Twitter) username', '', ['rules' => ['nullable', 'regex:/^@?[A-Za-z0-9_]{1,15}$/'], 'help' => 'For example @sellbeesstudio. Credits the studio on link previews in X.']),
            'google_verification' => $text('Google Search Console verification code', '', ['rules' => ['nullable', 'regex:/^[A-Za-z0-9_-]{10,100}$/'], 'help' => 'Only the content="…" value of the HTML tag Google gives you. Optional.']),
            'indexable' => $toggle('Show the website in search engines', true, ['help' => 'Turn off while the site is unfinished: search engines are asked not to list it, and the sitemap is withdrawn.']),
        ],
    ],

    'hero' => [
        'label' => 'Hero',
        'description' => 'The opening screen: headline, buttons, 3D camera, showreel card and capabilities ticker.',
        'anchor' => null,
        'fields' => [
            'eyebrow' => $text('Eyebrow label', 'Creative production studio'),
            'headline' => $text('Headline', 'We craft the films that make your brand'),
            'highlight' => $text('Headline — red ending', 'impossible to ignore.'),
            'text' => $textarea('Supporting text', 'From powerful brand stories to high-impact commercial productions, we turn creative visions into cinematic experiences.'),
            'primary_label' => $text('Main button label', 'Start a project'),
            'primary_link' => $link('Main button link', '#contact'),
            'secondary_label' => $text('Second button label', 'Explore our work'),
            'secondary_link' => $link('Second button link', '#work'),
            'camera_enabled' => $toggle('Show the 3D camera', true, ['help' => 'When off, the hero is a simple static headline.']),
            'reel_enabled' => $toggle('Show the showreel card', true),
            'reel_image' => $image('Showreel card image', 'hero-studio-shoot'),
            'reel_alt' => $text('Showreel card image description', 'Commercial shoot in a studio: a dancer performs under coloured light as a cinema camera rolls'),
            'reel_label' => $text('Play button label', 'Play showreel'),
            'reel_note' => $text('Handwritten note', 'Watch the reel'),
            'showreel_url' => $youtube('Showreel video', env('STUDIO_SHOWREEL_URL'), ['help' => 'Leave empty to play a placeholder slideshow.']),
            'capabilities_enabled' => $toggle('Show the capabilities ticker', true),
            'capabilities' => $tags('Capabilities ticker', ['Commercials', 'Brand Films', 'Product Stories', 'Documentaries', 'Corporate Films', 'Events', 'Podcasts', 'Social Content', 'Post Production']),
        ],
    ],

    'camera_flight' => [
        'label' => '3D camera flight',
        'description' => 'Scroll-driven 3D scene that flies through storyboard frames with scene captions.',
        'anchor' => 'flight',
        'fields' => [
            ...$nav(),
            'eyebrow' => $text('Eyebrow label', 'Camera flight'),
            'title' => $text('Title', 'Step inside the frame'),
            'intro' => $textarea('Intro text', 'Scroll to move the camera through a production — from the first idea to the final cut.'),
            'chapters' => $list('Scene captions', 'title', [
                'label' => $text('Scene name'),
                'title' => $text('Caption headline'),
                'text' => $textarea('Caption text'),
            ], [
                ['label' => 'Concept', 'title' => 'Every story starts with a single frame.', 'text' => 'We find the idea your audience will remember, then build every shot around it.'],
                ['label' => 'Pre-production', 'title' => 'We plan the shot before we roll.', 'text' => 'Scripts, storyboards, locations and crew, locked in before the first take.'],
                ['label' => 'On set', 'title' => 'Then we chase the light.', 'text' => 'Cinema cameras, movement and lighting that make a brand feel bigger than its budget.'],
                ['label' => 'The edit', 'title' => 'And cut it until it hits.', 'text' => 'Edit, colour, sound and motion, tuned for every screen it lands on.'],
            ], ['max' => 8, 'help' => 'Captions are spaced evenly along the flight.']),
            'end_title' => $text('Closing headline', 'Lights. Camera. Your brand.'),
            'end_cta_label' => $text('Closing button label', 'Start your production'),
            'end_cta_link' => $link('Closing button link', '#contact'),
            'frames' => $list('Storyboard frames', 'word', [
                'word' => $text('Big word'),
                'shot' => $text('Shot label'),
                'photo' => $image('Photo (optional)', '', ['help' => 'A landscape ImgBB or Cloudinary photo. Leave empty for a generated storyboard card.']),
            ], [
                ['word' => 'Commercial', 'shot' => 'Wide', 'photo' => ''],
                ['word' => 'Brand film', 'shot' => 'Tracking', 'photo' => ''],
                ['word' => 'Product', 'shot' => 'Macro', 'photo' => ''],
                ['word' => 'Storyboard', 'shot' => 'Frame 01', 'photo' => ''],
                ['word' => 'Corporate', 'shot' => 'Interview', 'photo' => ''],
                ['word' => 'Events', 'shot' => 'Crane', 'photo' => ''],
                ['word' => 'Podcast', 'shot' => 'Two-shot', 'photo' => ''],
                ['word' => 'Documentary', 'shot' => 'Handheld', 'photo' => ''],
                ['word' => 'Social', 'shot' => 'Vertical', 'photo' => ''],
                ['word' => 'Colour grade', 'shot' => 'Suite', 'photo' => ''],
                ['word' => 'Sound design', 'shot' => 'Mix', 'photo' => ''],
                ['word' => 'Final cut', 'shot' => 'Master', 'photo' => ''],
            ], ['max' => 16]),
        ],
    ],

    'studio_intro' => [
        'label' => 'Studio introduction',
        'description' => '"Still shooting good reasons?" — philosophy, photo collage and three pillars.',
        'anchor' => 'about',
        'fields' => [
            ...$nav('About'),
            ...$heading('Our philosophy', 'Still shooting', 'good reasons?', 'Most brand videos are made to tick a box. Ours are made to be remembered. We are a creative production studio of directors, cinematographers, photographers and editors who treat every brief — a fifteen-second product loop or a long-form documentary — with the same cinematic obsession.'),
            'ghost_word' => $text('Large background word', 'Studio'),
            'main_image' => $image('Collage — main photo', 'intro-clapper-location'),
            'main_alt' => $text('Main photo description', 'Film slate held up on an outdoor commercial location'),
            'secondary_image' => $image('Collage — second photo', 'intro-photo-studio'),
            'secondary_alt' => $text('Second photo description', 'Black-and-white photo studio with softboxes and a seamless backdrop'),
            'detail_image' => $image('Collage — detail photo', 'intro-cinema-lens'),
            'detail_alt' => $text('Detail photo description', 'Close-up of a cinema camera lens'),
            'accent_image' => $image('Collage — accent photo', 'intro-slate-closeup'),
            'accent_alt' => $text('Accent photo description', 'Behind the scenes: colourful film slate in front of an actor'),
            'crew_image' => $image('Collage — crew photo', 'intro-street-photographer'),
            'crew_alt' => $text('Crew photo description', 'Photographer shooting on a busy city street'),
            'hand_note' => $text('Handwritten note', 'Every frame counts'),
            'badge' => $text('Badge text', 'Concept · Shoot · Finish'),
            'pillars' => $list('Pillars', 'label', [
                'label' => $text('Title'),
                'text' => $textarea('Text'),
            ], [
                ['label' => 'Story first', 'text' => 'Every frame serves the idea — never the other way round.'],
                ['label' => 'Crafted end-to-end', 'text' => 'Concept, shoot and post under one roof, one creative vision.'],
                ['label' => 'Built to perform', 'text' => 'Films designed for where they will actually be watched.'],
            ], ['max' => 6]),
        ],
    ],

    'services' => [
        'label' => 'What we do',
        'description' => 'The services list, each with an image, description and included items.',
        'anchor' => 'services',
        'fields' => [
            ...$nav('Services'),
            ...$heading('Services', 'What we do', '', 'Eight core capabilities, one creative standard. Pick a single service or bring us the whole production.'),
            'hand_note' => $text('Handwritten note', 'Start here'),
            'explore_label' => $text('"Explore" button label', 'Explore service'),
            'included_label' => $text('"Included" heading', "What's included"),
            'start_label' => $text('"Start" button label', 'Start this project'),
            'items' => $list('Services', 'title', [
                'category' => $text('Category'),
                'title' => $text('Title'),
                'description' => $textarea('Description'),
                'image' => $image('Image'),
                'alt' => $text('Image description'),
                'tags' => $tags("What's included"),
                'inquiry_service' => $text('Contact form service', '', ['help' => 'The key of a service in the Contact section. Pressing "Start this project" selects it in the form.']),
            ], [
                ['category' => 'Advertising', 'title' => 'Commercial Film Production', 'description' => 'Broadcast and digital commercials with full crew, casting, locations and art direction — crafted to stop the scroll and sell the idea in seconds.', 'image' => 'service-commercial', 'alt' => 'Sports car on a dark road during a commercial shoot', 'tags' => ['TV & Online Spots', 'Cut-downs', 'Campaigns'], 'inquiry_service' => 'commercial'],
                ['category' => 'Brand', 'title' => 'Brand & Promotional Videos', 'description' => 'Brand films and promos that put your values, people and purpose on screen — the story that makes an audience care before they buy.', 'image' => 'service-brand', 'alt' => 'Neon-lit city street at night with red lanterns', 'tags' => ['Brand Films', 'Launch Videos', 'Manifestos'], 'inquiry_service' => 'brand'],
                ['category' => 'Product', 'title' => 'Product Photography & Videography', 'description' => 'Studio and lifestyle product imagery, macro detail and motion loops for e-commerce, launches and paid social.', 'image' => 'service-product', 'alt' => 'Photo studio set with softbox lighting and plants', 'tags' => ['Stills', 'Motion Loops', 'E-commerce'], 'inquiry_service' => 'product'],
                ['category' => 'Corporate', 'title' => 'Corporate Film Production', 'description' => 'Company profiles, culture films, recruitment and internal communications — polished, human and on-brand.', 'image' => 'service-corporate', 'alt' => 'Team meeting in a bright, modern office', 'tags' => ['Company Profiles', 'Culture', 'Recruitment'], 'inquiry_service' => 'corporate'],
                ['category' => 'Live', 'title' => 'Event Photography & Videography', 'description' => 'Multi-camera coverage of conferences, launches and live experiences, with same-day highlight edits when the moment matters.', 'image' => 'service-event', 'alt' => 'Audience watching a keynote at a conference', 'tags' => ['Conferences', 'Launches', 'Same-day Edits'], 'inquiry_service' => 'event'],
                ['category' => 'Audio + Video', 'title' => 'Podcast Production', 'description' => 'Multi-camera video podcasts with broadcast audio, set design, editing and clip packages ready for every platform.', 'image' => 'service-podcast', 'alt' => 'Studio microphone on a boom arm in a dark podcast studio', 'tags' => ['Video Podcasts', 'Sound', 'Clips'], 'inquiry_service' => 'podcast'],
                ['category' => 'Story', 'title' => 'Documentary & Storytelling', 'description' => 'Character-led documentaries and long-form stories, researched with care and shot with a cinematic eye.', 'image' => 'service-documentary', 'alt' => 'Photographer standing on a rock above a misty valley', 'tags' => ['Short Docs', 'Series', 'Impact Stories'], 'inquiry_service' => 'documentary'],
                ['category' => 'Finishing', 'title' => 'Post Production & Editing', 'description' => 'Editing, color grading, sound design, motion graphics and versioning — finishing that turns good footage into a great film.', 'image' => 'service-post', 'alt' => 'Video editing timeline on a monitor', 'tags' => ['Edit', 'Color', 'Sound', 'Motion'], 'inquiry_service' => 'post'],
            ], ['max' => 20]),
            'footer_note' => $text('Note above the button', 'Not sure which service fits?'),
            'cta_label' => $text('Button label', 'Talk to a producer'),
            'cta_link' => $link('Button link', '#contact'),
        ],
    ],

    'featured_productions' => [
        'label' => 'Featured productions',
        'description' => 'Headings for the project cards. The projects themselves are managed in the Projects area.',
        'anchor' => 'work',
        'manage' => ['label' => 'Manage projects', 'href' => '/admin/projects', 'text' => 'Add, edit, hide and reorder projects in the Projects area. This section only holds its headings.'],
        'fields' => [
            ...$nav('Our Work'),
            ...$heading('Featured productions', 'Built to make', 'an impact', 'Brand films, commercials and product stories — each one built around a single idea and finished with obsessive craft.'),
            'ghost_word' => $text('Large background word', 'Work'),
            'hand_note' => $text('Handwritten note', 'Click a project for the full story'),
        ],
    ],

    'production_process' => [
        'label' => 'Production process',
        'description' => 'The step-by-step timeline from first idea to delivery.',
        'anchor' => 'process',
        'fields' => [
            ...$nav(),
            ...$heading('The production process', 'From first idea', 'to final frame', 'A clear five-stage workflow with one producer, defined milestones and no surprises.'),
            'hand_note' => $text('Handwritten note', 'Your film, delivered everywhere'),
            'steps' => $list('Steps', 'title', [
                'title' => $text('Title'),
                'text' => $textarea('Text'),
                'image' => $image('Image'),
                'alt' => $text('Image description'),
                'points' => $tags('Checklist'),
            ], [
                ['title' => 'Discovery', 'text' => 'Understanding the brand, audience, goals and creative requirements — so every decision that follows has a reason.', 'image' => 'process-discovery', 'alt' => 'Two people discussing a project across a table with a laptop', 'points' => ['Brief & objectives', 'Audience insight', 'Budget & scope']],
                ['title' => 'Creative Direction', 'text' => 'Concept development, scripting, storyboarding and visual planning that lock the idea before a single frame is shot.', 'image' => 'process-direction', 'alt' => 'Fountain pen resting on a handwritten script', 'points' => ['Concepts & treatments', 'Scripts & storyboards', 'Casting & locations']],
                ['title' => 'Production', 'text' => 'Professional filming, photography, lighting, direction and execution with a crew sized precisely to the job.', 'image' => 'process-production', 'alt' => 'Person holding a film clapperboard in front of their face', 'points' => ['Direction & cinematography', 'Lighting & grip', 'Sound & stills']],
                ['title' => 'Post Production', 'text' => 'Editing, color grading, sound design, motion graphics and the craft that gives a film its finish.', 'image' => 'process-post', 'alt' => 'Editing suite with dual monitors in a dark room', 'points' => ['Offline & online edit', 'Color grade', 'Sound mix & motion']],
                ['title' => 'Delivery', 'text' => 'Final optimized content for websites, social media, advertising and every platform your audience lives on.', 'image' => 'process-delivery', 'alt' => 'Crowd holding up phones recording a live show', 'points' => ['Platform versions', 'Subtitles & formats', 'Archive & assets']],
            ], ['max' => 10]),
        ],
    ],

    'creative_network' => [
        'label' => 'Creative network',
        'description' => 'Team roles, portrait collage and headline statistics.',
        'anchor' => 'team',
        'fields' => [
            ...$nav(),
            ...$heading('The creative network', 'One creative network.', 'Endless possibilities.', 'A core studio team backed by a trusted network of specialists — assembled around each production, never off the shelf.'),
            'hand_note' => $text('Handwritten note', 'Meet the crew'),
            'roster_label' => $text('Roster title', 'Production roster'),
            'roles' => $list('Roles', 'role', [
                'role' => $text('Role'),
                'text' => $text('Description'),
                'image' => $image('Portrait'),
            ], [
                ['role' => 'Directors', 'text' => 'Story-first directors for commercials, brand films and documentary.', 'image' => 'portrait-05'],
                ['role' => 'Cinematographers', 'text' => 'DPs who shape light, lens and movement into a visual language.', 'image' => 'portrait-06'],
                ['role' => 'Photographers', 'text' => 'Product, portrait and campaign photographers, studio or on location.', 'image' => 'portrait-02'],
                ['role' => 'Editors', 'text' => 'Editors who find rhythm, emotion and the story inside the footage.', 'image' => 'portrait-01'],
                ['role' => 'Motion Designers', 'text' => 'Titles, graphics and animation that move with the brand.', 'image' => 'portrait-08'],
                ['role' => 'Production Crew', 'text' => 'Producers, gaffers, grips, sound and art teams who make it happen.', 'image' => 'portrait-03'],
            ], ['max' => 12]),
            'collage' => $images('Portrait collage', ['portrait-04', 'portrait-07', 'portrait-09', 'portrait-10', 'portrait-11', 'portrait-12', 'portrait-13'], ['help' => 'Up to 7 portraits, shown around the featured role.', 'max' => 7]),
            'collage_alt' => $text('Collage photo description', 'Member of the studio creative network'),
            'stats_enabled' => $toggle('Show statistics', true),
            'stats' => $list('Statistics', 'label', [
                'value' => $number('Number', 0, ['rules' => ['required']]),
                'suffix' => $text('After the number', '', ['help' => 'For example "+" or "%".']),
                'label' => $text('Label'),
            ], [
                ['value' => 120, 'suffix' => '+', 'label' => 'Productions delivered'],
                ['value' => 40, 'suffix' => '+', 'label' => 'Creative professionals'],
                ['value' => 65, 'suffix' => '+', 'label' => 'Client collaborations'],
                ['value' => 12, 'suffix' => '', 'label' => 'Countries filmed in'],
            ], ['max' => 6, 'help' => 'Placeholder figures: replace them with verified numbers.']),
        ],
    ],

    'testimonials' => [
        'label' => 'Testimonials',
        'description' => 'Client quotes and a video testimonial. The first quote is featured.',
        'anchor' => 'testimonials',
        'fields' => [
            ...$nav(),
            ...$heading('Client testimonials', 'What our clients', 'are saying', 'The work speaks first — but the people we make it with say it best. These are placeholders until approved client quotes are added.'),
            'hand_note' => $text('Handwritten note', 'Real words go here'),
            'badge' => $text('Badge on each quote', 'Sample', ['help' => 'Leave empty once the quotes are real.']),
            'items' => $list('Quotes', 'name', [
                'quote' => $textarea('Quote'),
                'name' => $text('Name'),
                'role' => $text('Role and company'),
                'initials' => $text('Initials', '', ['rules' => ['max:4']]),
            ], [
                ['quote' => 'Placeholder testimonial. Replace this with a real quote from a client describing what it was like to work with the studio — the process, the team and how the finished film was received.', 'name' => 'Client Name', 'role' => 'Role, Company', 'initials' => 'CN'],
                ['quote' => 'Placeholder testimonial. A short, specific client quote about results works best here — for example, how the campaign performed after launch.', 'name' => 'Client Name', 'role' => 'Role, Company', 'initials' => 'CN'],
                ['quote' => 'Placeholder testimonial. Use this space for a quote about the creative direction, the crew on set, or the quality of the final delivery.', 'name' => 'Client Name', 'role' => 'Role, Organization', 'initials' => 'CN'],
                ['quote' => 'Placeholder testimonial. Add a quote from a repeat client about the long-term partnership with the studio.', 'name' => 'Client Name', 'role' => 'Role, Brand', 'initials' => 'CN'],
            ], ['max' => 12]),
            'video_enabled' => $toggle('Show the video testimonial', true),
            'video_url' => $youtube('Video testimonial', env('STUDIO_TESTIMONIAL_VIDEO_URL')),
            'video_image' => $image('Video thumbnail', 'testimonial-video'),
            'video_alt' => $text('Thumbnail description', 'Placeholder video testimonial thumbnail'),
            'video_label' => $text('Video label', 'Sample video testimonial'),
            'video_name' => $text('Video client name', 'Client Name — Role, Company'),
        ],
    ],

    'expertise' => [
        'label' => 'Expertise',
        'description' => 'Image tiles for each kind of production, plus a call-to-action tile.',
        'anchor' => 'expertise',
        'fields' => [
            ...$nav(),
            ...$heading('Our expertise', 'Creative production.', 'Without limits.', 'One studio for every format your brand needs — from a single hero image to a full multi-platform campaign.'),
            'items' => $list('Tiles', 'title', [
                'title' => $text('Title'),
                'image' => $image('Image'),
                'alt' => $text('Image description'),
                'featured' => $toggle('Large featured tile', false),
                'link' => $link('Link'),
            ], [
                ['title' => 'Commercial Production', 'image' => 'expertise-commercial', 'alt' => 'Cinema cameras lit in red and blue neon', 'featured' => false, 'link' => '#contact'],
                ['title' => 'Product Photography', 'image' => 'expertise-product', 'alt' => 'Smartwatch product shot on a white background', 'featured' => false, 'link' => '#contact'],
                ['title' => 'Brand Films', 'image' => 'expertise-brand', 'alt' => 'Projector beam cutting through a dark red room', 'featured' => true, 'link' => '#contact'],
                ['title' => 'Podcast Production', 'image' => 'expertise-podcast', 'alt' => 'On-air sign and microphone in a broadcast studio', 'featured' => false, 'link' => '#contact'],
                ['title' => 'Corporate Films', 'image' => 'expertise-corporate', 'alt' => 'Team gathered in a creative office for a briefing', 'featured' => false, 'link' => '#contact'],
                ['title' => 'Event Coverage', 'image' => 'expertise-event', 'alt' => 'Concert crowd with hands raised under stage lights', 'featured' => false, 'link' => '#contact'],
                ['title' => 'Documentary Production', 'image' => 'expertise-documentary', 'alt' => 'Misty green mountain valley at sunrise', 'featured' => false, 'link' => '#contact'],
                ['title' => 'Social Media Content', 'image' => 'expertise-social', 'alt' => 'DJ performing to a crowd under smoke and lights', 'featured' => false, 'link' => '#contact'],
            ], ['max' => 16, 'help' => 'Only the first tile marked "Large featured tile" is shown large.']),
            'featured_label' => $text('Featured tile label', 'Our signature'),
            'extra_enabled' => $toggle('Show the call-to-action tile', true),
            'extra_label' => $text('Call-to-action tile label', 'Something else?'),
            'extra_title' => $text('Call-to-action tile headline', 'Tell us the idea'),
            'extra_link' => $link('Call-to-action tile link', '#contact'),
        ],
    ],

    'contact' => [
        'label' => 'Contact & inquiry form',
        'description' => 'Contact details, social links and the project inquiry form with its options.',
        'anchor' => 'contact',
        'fields' => [
            ...$nav('Contact'),
            'eyebrow' => $text('Eyebrow label', "Let's create something"),
            'title' => $text('Headline', 'Your next big idea'),
            'highlight' => $text('Headline — red second line', 'starts here.'),
            'intro' => $textarea('Intro text', 'Tell us about the project — the goal, the audience, the deadline. A producer will review your brief and come back within two business days with questions, ideas or a tailored proposal.'),
            'background_image' => $image('Background image', 'contact-cinema'),
            'show_details' => $toggle('Show contact details', true, ['help' => 'Email, phone, location and hours from Site settings.']),
            'socials_label' => $text('Social links heading', 'Follow the work'),
            'hand_note' => $text('Handwritten note', "Fill this in, we'll do the rest"),
            'form_title' => $text('Form title', 'Project inquiry'),
            'reply_badge' => $text('Reply time badge', 'Replies within 48h'),
            'privacy_note' => $text('Privacy note', 'We only use your details to respond to this inquiry.'),
            'submit_label' => $text('Send button label', 'Send inquiry'),
            'success_title' => $text('Thank-you headline', "That's a wrap."),
            'success_message' => $textarea('Thank-you message', 'Thank you — your inquiry has been received. A producer will be in touch within two business days.'),
            'services' => $list('Form — services', 'label', [
                'key' => $text('Key', '', $optionKey),
                'label' => $text('Label', '', ['rules' => ['required']]),
            ], [
                ['key' => 'commercial', 'label' => 'Commercial Film Production'],
                ['key' => 'brand', 'label' => 'Brand & Promotional Video'],
                ['key' => 'product', 'label' => 'Product Photography & Video'],
                ['key' => 'corporate', 'label' => 'Corporate Film'],
                ['key' => 'event', 'label' => 'Event Photography & Videography'],
                ['key' => 'podcast', 'label' => 'Podcast Production'],
                ['key' => 'documentary', 'label' => 'Documentary & Storytelling'],
                ['key' => 'post', 'label' => 'Post Production & Editing'],
                ['key' => 'social', 'label' => 'Social Media Content'],
                ['key' => 'other', 'label' => 'Something else'],
            ], ['max' => 30, 'min' => 1]),
            'budgets' => $list('Form — budget ranges', 'label', [
                'key' => $text('Key', '', $optionKey),
                'label' => $text('Label', '', ['rules' => ['required']]),
            ], [
                ['key' => 'under-5k', 'label' => 'Under $5,000'],
                ['key' => '5k-15k', 'label' => '$5,000 – $15,000'],
                ['key' => '15k-50k', 'label' => '$15,000 – $50,000'],
                ['key' => '50k-plus', 'label' => '$50,000+'],
                ['key' => 'undecided', 'label' => 'Not sure yet'],
            ], ['max' => 12, 'min' => 1]),
            'timelines' => $list('Form — timelines', 'label', [
                'key' => $text('Key', '', $optionKey),
                'label' => $text('Label', '', ['rules' => ['required']]),
            ], [
                ['key' => 'asap', 'label' => 'As soon as possible'],
                ['key' => '1-month', 'label' => 'Within 1 month'],
                ['key' => '1-3-months', 'label' => '1 – 3 months'],
                ['key' => '3-plus-months', 'label' => '3+ months'],
                ['key' => 'flexible', 'label' => 'Flexible'],
            ], ['max' => 12, 'min' => 1]),
        ],
    ],

    'faq' => [
        'label' => 'FAQ',
        'description' => 'Frequently asked questions.',
        'anchor' => 'faq',
        'fields' => [
            ...$nav(),
            'eyebrow' => $text('Eyebrow label', 'FAQ'),
            'title' => $text('Headline', 'Before we'),
            'highlight' => $text('Headline — red second line', 'get started'),
            'hand_note' => $text('Handwritten note', 'Any questions?'),
            'items' => $list('Questions', 'question', [
                'question' => $text('Question'),
                'answer' => $textarea('Answer'),
            ], [
                ['question' => 'What services does the studio offer?', 'answer' => 'We produce commercials, brand and promotional films, corporate videos, product photography and video, social media content, documentaries, event coverage and video podcasts. We also offer creative direction and full post production — editing, color grading, sound design and motion graphics — as standalone services.'],
                ['question' => 'How does the production process work?', 'answer' => 'Every project moves through five stages: discovery, creative direction, production, post production and delivery. You get a dedicated producer as a single point of contact, clear milestones, and review rounds at the treatment, rough cut and final cut stages.'],
                ['question' => 'Do you work with international clients?', 'answer' => 'Yes. We collaborate remotely across time zones, and can travel with our core team or build a local crew wherever the shoot takes place. Reviews and approvals happen online, so location is never a barrier.'],
                ['question' => 'Can you create customized production packages?', 'answer' => 'Absolutely. Most of our work is scoped to the project — from a single product shoot to a full campaign with multiple deliverables. Tell us your goals and budget and we will recommend the right approach.'],
                ['question' => 'Do you provide equipment and production crew?', 'answer' => 'Yes. We supply cinema cameras, lenses, lighting, grip, audio and drone units, along with directors, cinematographers, photographers, producers and crew sized to the production.'],
                ['question' => 'How long does a typical project take?', 'answer' => 'A product shoot or event can be turned around within days. Brand films and commercials typically take four to eight weeks from brief to delivery, depending on scope, locations and post production.'],
                ['question' => 'How can I get a quotation?', 'answer' => 'Fill in the project inquiry form above with as much detail as you can — services, budget range, timeline and references. We respond within two business days with questions or a tailored proposal.'],
            ], ['max' => 30]),
            'footer_text' => $text('Text under the questions', 'Still have a question?'),
            'footer_link_label' => $text('Link label', 'Ask us directly'),
            'footer_link' => $link('Link', '#contact'),
        ],
    ],

    'final_cta' => [
        'label' => 'Final call to action',
        'description' => '"Let\'s make something worth watching." — also shown at the end of case study pages.',
        'anchor' => null,
        'fields' => [
            'eyebrow' => $text('Eyebrow label', 'Now booking new productions'),
            'title' => $text('Headline', "Let's make something"),
            'highlight' => $text('Headline — red second line', 'worth watching.'),
            'button_label' => $text('Button label', 'Start your project'),
            'button_link' => $link('Button link', '#contact'),
            'background_image' => $image('Background image', 'cta-projector'),
            'hand_note' => $text('Handwritten note', 'See you on set'),
        ],
    ],

];
