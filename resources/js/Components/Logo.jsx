import { usePage } from '@inertiajs/react';
import { resolveImage } from '@/lib/media';

const BUNDLED_LOGOS = {
    light: '/logo-light.png',
    dark: '/logo-dark.png',
};

/**
 * Studio logo: the logo from Site settings when one is set, otherwise the
 * bundled logo for the surface it sits on — "light" (the original logo with
 * dark lettering, for the whitish header) or "dark" (lettering turned
 * off-white, for dark areas). It sits with some space around it on a plate
 * of scratch marks that trail out beyond it: white on dark, black on light.
 */
export default function Logo({ surface = 'dark', className = '', imageClassName = 'h-10 sm:h-11' }) {
    const { studio, media } = usePage().props;
    const logo = resolveImage(studio.logo || BUNDLED_LOGOS[surface], media);

    return (
        <span className={`scratch-plate inline-flex items-center ${surface === 'light' ? 'scratch-plate-light' : ''} ${className}`}>
            <img src={logo.src} alt={studio.name} className={`block w-auto max-w-[240px] object-contain ${imageClassName}`} />
        </span>
    );
}
