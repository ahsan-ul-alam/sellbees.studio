<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateAppearanceRequest;
use App\Support\Appearance;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class AppearanceController extends Controller
{
    /**
     * Fonts, colours and presets for the public website, with a live preview.
     */
    public function edit(Appearance $appearance): Response
    {
        $fonts = config('appearance.fonts');

        return Inertia::render('Admin/Appearance', [
            'settings' => $appearance->settings(),
            'defaults' => $appearance->defaults(),
            'isCustomized' => $appearance->isCustomized(),
            'fonts' => array_map(fn (array $font): array => [
                'family' => $font['family'],
                'stack' => $font['stack'],
                'category' => $font['category'],
                'weights' => $font['weights'],
                'roles' => $font['roles'],
                'headingWeight' => $font['heading_weight'],
                'leading' => $font['leading'],
                'tracking' => $font['tracking'],
            ], $fonts),
            'bodyWeights' => Appearance::BODY_WEIGHTS,
            'colors' => array_map(fn (array $color): array => [
                'label' => $color['label'],
                'help' => $color['help'],
                'variable' => $color['variable'],
            ], config('appearance.colors')),
            'contrastRules' => array_map(fn (array $rule): array => [
                'foreground' => $rule[0],
                'background' => $rule[1],
                'minimum' => $rule[2],
                'what' => $rule[3],
            ], config('appearance.contrast')),
            'footerLinkStrength' => config('appearance.footer_link_strength'),
            'presets' => config('appearance.presets'),
            'textScales' => config('appearance.text_scales'),
            'headingScales' => config('appearance.heading_scales'),
            'headingCases' => config('appearance.heading_cases'),
            'fontFaces' => $appearance->fontFaceCss(array_keys($fonts)),
        ]);
    }

    public function update(UpdateAppearanceRequest $request, Appearance $appearance): RedirectResponse
    {
        $appearance->save($request->validated());

        return Inertia::flash('success', 'Appearance saved — the website now uses the new look.')->back();
    }

    /**
     * Go back to the original Sellbees look.
     */
    public function destroy(Appearance $appearance): RedirectResponse
    {
        $appearance->reset();

        return Inertia::flash('success', 'Appearance reset to the original Sellbees look.')->back();
    }
}
