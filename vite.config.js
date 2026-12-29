import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Fonts offered in Admin → Appearance (config/appearance.php). All are
 * downloaded once at build time and served from this website, so visitors
 * never contact a font CDN. Each page only loads the families it uses
 * (@fonts in app.blade.php) and only preloads their regular weight.
 */
const selectableFont = (family, weights = [400, 500, 600, 700, 800]) =>
    bunny(family, {
        weights,
        preload: [{ weight: 400 }],
        optimizedFallbacks: false,
    });

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.jsx'],
            refresh: true,
            fonts: [
                bunny('Anton', {
                    weights: [400],
                    optimizedFallbacks: false,
                }),
                bunny('Instrument Sans', {
                    weights: [400, 500, 600, 700],
                    preload: [{ weight: 400 }, { weight: 500 }, { weight: 600 }],
                    optimizedFallbacks: false,
                }),
                bunny('JetBrains Mono', {
                    weights: [400, 500, 600, 700],
                    optimizedFallbacks: false,
                }),
                bunny('Caveat', {
                    weights: [600],
                    optimizedFallbacks: false,
                }),
                selectableFont('Inter'),
                selectableFont('Plus Jakarta Sans'),
                selectableFont('Poppins'),
                selectableFont('DM Sans'),
                selectableFont('Manrope'),
                selectableFont('Montserrat'),
                selectableFont('Lato', [400, 700, 900]),
                selectableFont('Roboto', [400, 500, 700, 900]),
            ],
        }),
        react(),
        tailwindcss(),
    ],
    resolve: {
        alias: {
            '@': '/resources/js',
        },
    },
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
});
