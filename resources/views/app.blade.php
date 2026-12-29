@inject('appearance', 'App\Support\Appearance')
@inject('siteContent', 'App\Support\SiteContent')
@php
    $isAdminPage = str_starts_with($page['component'] ?? '', 'Admin/');
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['scroll-smooth', 'admin-ui' => $isAdminPage])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="theme-color" content="{{ $isAdminPage ? '#0a0a0a' : $appearance->themeColor() }}">
        <meta name="color-scheme" content="{{ $isAdminPage ? 'dark' : $appearance->colorScheme() }}">

        @php
            $seo = $siteContent->seo($page);
            $icons = $siteContent->icons();
            $studio = $page['props']['studio'] ?? [];
            $isIndexable = ! $isAdminPage && $seo['indexable'] && ($page['component'] ?? '') !== 'Error';
        @endphp

        {{-- Fallback metadata; pages refine the title and description with the Inertia <Head> component. --}}
        <x-inertia::head>
            <title>{{ $seo['title'] }}</title>
            <meta name="description" content="{{ $seo['description'] }}" data-inertia="description">
        </x-inertia::head>

        @if ($isIndexable)
            <link rel="canonical" href="{{ url()->current() }}">
        @elseif (! $isAdminPage)
            <meta name="robots" content="noindex, nofollow">
        @endif
        @if (! $isAdminPage && $seo['googleVerification'])
            <meta name="google-site-verification" content="{{ $seo['googleVerification'] }}">
        @endif

        <meta property="og:type" content="{{ $seo['type'] }}">
        <meta property="og:site_name" content="{{ $seo['siteName'] }}">
        <meta property="og:title" content="{{ $seo['title'] }}">
        <meta property="og:description" content="{{ $seo['description'] }}">
        <meta property="og:url" content="{{ url()->current() }}">
        <meta property="og:image" content="{{ $seo['image'] }}">
        <meta property="og:image:alt" content="{{ $seo['title'] }}">
        <meta property="og:locale" content="{{ str_replace('-', '_', app()->getLocale()) }}">
        <meta name="twitter:card" content="summary_large_image">
        @if ($seo['twitterHandle'])
            <meta name="twitter:site" content="{{ $seo['twitterHandle'] }}">
        @endif
        <meta name="twitter:title" content="{{ $seo['title'] }}">
        <meta name="twitter:description" content="{{ $seo['description'] }}">
        <meta name="twitter:image" content="{{ $seo['image'] }}">

        @if ($icons['isCustom'])
            <link rel="icon" href="{{ $icons['icon'] }}"@if ($icons['iconType']) type="{{ $icons['iconType'] }}"@endif>
        @else
            <link rel="icon" href="/favicon.ico" sizes="48x48">
            <link rel="icon" href="{{ $icons['icon'] }}" type="image/png" sizes="96x96">
        @endif
        <link rel="apple-touch-icon" href="{{ $icons['appleTouch'] }}">
        <link rel="manifest" href="{{ route('seo.manifest') }}">

        @unless ($isAdminPage)
            <script type="application/ld+json">
                {!! json_encode(array_filter([
                    '@context' => 'https://schema.org',
                    '@type' => 'ProfessionalService',
                    'name' => $seo['siteName'],
                    'description' => $siteContent->seo()['description'],
                    'url' => url('/'),
                    'logo' => url('/icon-512.png'),
                    'image' => $siteContent->shareImage(),
                    'email' => $studio['contact']['email'] ?? null,
                    'telephone' => $studio['contact']['phone'] ?? null,
                    'sameAs' => array_values(array_filter(array_column($studio['socials'] ?? [], 'url'), fn ($url) => is_string($url) && str_starts_with($url, 'http'))) ?: null,
                ]), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) !!}
            </script>
        @endunless

        @fonts($isAdminPage ? $appearance->adminFontAliases() : $appearance->fontAliases())
        {{-- The look chosen in Admin → Appearance, as CSS variables for the public website. --}}
        <style id="site-theme">{!! $appearance->css() !!}</style>
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
    </head>
    <body class="bg-ink text-bone antialiased">
        <x-inertia::app />
    </body>
</html>
