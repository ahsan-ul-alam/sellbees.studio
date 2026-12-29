<?php

/*
|--------------------------------------------------------------------------
| Appearance
|--------------------------------------------------------------------------
|
| The fonts, colours and presets offered in Admin → Appearance. Choices are
| saved in the "settings" table (key "appearance") and turned into CSS
| variables for the public website by App\Support\Appearance; the admin
| panel always keeps the original Sellbees palette.
|
| Every font listed here is self-hosted at build time by vite.config.js
| (from Bunny Fonts, a privacy-friendly Google Fonts mirror), so the
| website never calls a third-party font server. Keep both lists in sync.
|
*/

$sans = fn (string $family, array $weights = [400, 500, 600, 700, 800]): array => [
    'family' => $family,
    'stack' => "'{$family}', ui-sans-serif, system-ui, sans-serif",
    'category' => 'Sans-serif',
    'weights' => $weights,
    'roles' => ['heading', 'body', 'nav'],
    'heading_weight' => 700,
    'leading' => '1',
    'tracking' => '-0.01em',
];

return [

    'fonts' => [
        'anton' => [
            'family' => 'Anton',
            'stack' => "'Anton', 'Impact', 'Arial Narrow', sans-serif",
            'category' => 'Condensed display',
            'weights' => [400],
            'roles' => ['heading', 'nav'],
            'heading_weight' => 400,
            'leading' => '0.92',
            'tracking' => '0.005em',
        ],
        'instrument-sans' => $sans('Instrument Sans', [400, 500, 600, 700]),
        'inter' => $sans('Inter'),
        'plus-jakarta-sans' => $sans('Plus Jakarta Sans'),
        'poppins' => $sans('Poppins'),
        'dm-sans' => $sans('DM Sans'),
        'manrope' => $sans('Manrope'),
        'montserrat' => $sans('Montserrat'),
        'lato' => [...$sans('Lato', [400, 700, 900]), 'heading_weight' => 900],
        'roboto' => $sans('Roboto', [400, 500, 700, 900]),
        'jetbrains-mono' => [
            'family' => 'JetBrains Mono',
            'stack' => "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
            'category' => 'Monospace',
            'weights' => [400, 500, 600, 700],
            'roles' => ['nav'],
            'heading_weight' => 700,
            'leading' => '1',
            'tracking' => '0',
        ],
    ],

    /*
     * Always loaded on the public website: the handwritten notes.
     */
    'fixed_fonts' => ['caveat'],

    'text_scales' => [
        '0.94' => 'Small',
        '1' => 'Default',
        '1.06' => 'Large',
        '1.12' => 'Extra large',
    ],

    'heading_scales' => [
        '0.85' => 'Smaller',
        '0.92' => 'Small',
        '1' => 'Default',
        '1.08' => 'Large',
        '1.16' => 'Larger',
    ],

    'heading_cases' => [
        'uppercase' => 'UPPERCASE',
        'none' => 'As typed',
    ],

    'typography_defaults' => [
        'heading_font' => 'anton',
        'heading_weight' => 400,
        'heading_case' => 'uppercase',
        'body_font' => 'instrument-sans',
        'body_weight' => 400,
        'nav_font' => 'jetbrains-mono',
        'text_scale' => '1',
        'heading_scale' => '1',
    ],

    /*
     * Each colour: the CSS variable it sets and its default (the original
     * Sellbees palette).
     */
    'colors' => [
        'primary' => ['label' => 'Primary', 'help' => 'Brand colour: highlights, icons, focus rings, glows.', 'variable' => '--color-ember', 'default' => '#ffc20e'],
        'secondary' => ['label' => 'Secondary — header bar', 'help' => 'The top navigation bar. Its text and logo switch to black or white automatically.', 'variable' => '--color-secondary', 'default' => '#fbfaf6'],
        'accent' => ['label' => 'Accent', 'help' => 'Highlighted words, numbers and links shown as text.', 'variable' => '--color-ember-ink', 'default' => '#ffc20e'],
        'background' => ['label' => 'Background', 'help' => 'The page background.', 'variable' => '--color-ink', 'default' => '#0a0a0a'],
        'surface' => ['label' => 'Surface / cards', 'help' => 'Cards, panels and form fields.', 'variable' => '--color-coal', 'default' => '#131312'],
        'text' => ['label' => 'Main text', 'help' => 'Headings and body text.', 'variable' => '--color-bone', 'default' => '#f4f1ea'],
        'muted' => ['label' => 'Muted text', 'help' => 'Descriptions, captions and secondary text.', 'variable' => '--color-mist', 'default' => '#9b988f'],
        'border' => ['label' => 'Borders', 'help' => 'Dividers and outlines.', 'variable' => '--color-line', 'default' => '#2b2b28'],
        'button' => ['label' => 'Button background', 'help' => 'Main call-to-action buttons.', 'variable' => '--color-button', 'default' => '#ffc20e'],
        'button_text' => ['label' => 'Button text', 'help' => 'Text on the main buttons.', 'variable' => '--color-on-button', 'default' => '#0b0b0b'],
        'footer' => ['label' => 'Footer background', 'help' => 'The site footer.', 'variable' => '--color-footer', 'default' => '#0a0a0a'],
        'footer_text' => ['label' => 'Footer text', 'help' => 'Footer headings; links use a softer shade of it.', 'variable' => '--color-footer-text', 'default' => '#f4f1ea'],
    ],

    /*
     * WCAG 2.1 contrast the palette must meet before it can be saved:
     * [foreground, background, minimum ratio, what it is for].
     */
    'contrast' => [
        ['text', 'background', 4.5, 'main text on the background'],
        ['text', 'surface', 4.5, 'main text on cards'],
        ['muted', 'background', 4.5, 'muted text on the background'],
        ['muted', 'surface', 4.5, 'muted text on cards'],
        ['accent', 'background', 4.5, 'accent text on the background'],
        ['primary', 'background', 3.0, 'primary highlights on the background'],
        ['button_text', 'button', 4.5, 'button text on the button'],
        ['footer_text', 'footer', 4.5, 'footer text on the footer'],
    ],

    /*
     * Footer links are drawn with the footer text colour at this strength
     * over the footer background.
     */
    'footer_link_strength' => 0.65,

    'presets' => [
        'sellbees-night' => [
            'label' => 'Sellbees Night',
            'description' => 'The original: brand yellow on deep black.',
            'colors' => [
                'primary' => '#ffc20e', 'secondary' => '#fbfaf6', 'accent' => '#ffc20e',
                'background' => '#0a0a0a', 'surface' => '#131312', 'text' => '#f4f1ea', 'muted' => '#9b988f', 'border' => '#2b2b28',
                'button' => '#ffc20e', 'button_text' => '#0b0b0b', 'footer' => '#0a0a0a', 'footer_text' => '#f4f1ea',
            ],
        ],
        'midnight-blue' => [
            'label' => 'Midnight Blue',
            'description' => 'Cool navy with an electric blue accent.',
            'colors' => [
                'primary' => '#5b8cff', 'secondary' => '#eef2ff', 'accent' => '#8fb0ff',
                'background' => '#0b1020', 'surface' => '#121a2e', 'text' => '#eef2ff', 'muted' => '#9aa6c4', 'border' => '#26304a',
                'button' => '#5b8cff', 'button_text' => '#0b1020', 'footer' => '#070b16', 'footer_text' => '#eef2ff',
            ],
        ],
        'forest-studio' => [
            'label' => 'Forest Studio',
            'description' => 'Deep green with a fresh mint highlight.',
            'colors' => [
                'primary' => '#3ddc84', 'secondary' => '#f2f6f1', 'accent' => '#6be6a0',
                'background' => '#0c120f', 'surface' => '#131c17', 'text' => '#eef3ee', 'muted' => '#9db0a4', 'border' => '#26332b',
                'button' => '#3ddc84', 'button_text' => '#06120b', 'footer' => '#080d0a', 'footer_text' => '#eef3ee',
            ],
        ],
        'crimson-cinema' => [
            'label' => 'Crimson Cinema',
            'description' => 'Theatre red on warm black.',
            'colors' => [
                'primary' => '#e5484d', 'secondary' => '#f7f1ee', 'accent' => '#ff8a8d',
                'background' => '#0d0a0a', 'surface' => '#171111', 'text' => '#f6efec', 'muted' => '#b3a19c', 'border' => '#35251f',
                'button' => '#e5484d', 'button_text' => '#120707', 'footer' => '#080606', 'footer_text' => '#f6efec',
            ],
        ],
        'monochrome' => [
            'label' => 'Monochrome',
            'description' => 'Pure black and white, no colour.',
            'colors' => [
                'primary' => '#f5f5f5', 'secondary' => '#f5f5f5', 'accent' => '#ffffff',
                'background' => '#0a0a0a', 'surface' => '#151515', 'text' => '#f5f5f5', 'muted' => '#a3a3a3', 'border' => '#2a2a2a',
                'button' => '#f5f5f5', 'button_text' => '#0a0a0a', 'footer' => '#000000', 'footer_text' => '#f5f5f5',
            ],
        ],
        'paper-and-ink' => [
            'label' => 'Paper & Ink',
            'description' => 'A light theme: warm paper, black ink, gold accents.',
            'colors' => [
                'primary' => '#a37400', 'secondary' => '#161513', 'accent' => '#7d5900',
                'background' => '#f6f4ef', 'surface' => '#ffffff', 'text' => '#161513', 'muted' => '#5f5b53', 'border' => '#dcd7cc',
                'button' => '#161513', 'button_text' => '#ffc20e', 'footer' => '#161513', 'footer_text' => '#f6f4ef',
            ],
        ],
    ],

];
