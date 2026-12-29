import { isHex, readableTextOn } from '@/lib/color';

/**
 * A colour token of the current page, e.g. themeColor('ember'), for code that
 * draws outside CSS (canvas, Three.js). Falls back when it is not a hex colour.
 */
export function themeColor(name, fallback) {
    if (typeof document === 'undefined') {
        return fallback;
    }

    const value = getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim().toLowerCase();

    return isHex(value) ? value : fallback;
}

/**
 * The CSS variables for a look, the same as App\Support\Appearance::variables()
 * builds for the public website. Used by the admin live preview.
 *
 * @param {{typography: object, colors: Record<string, string>}} settings
 * @param {{fonts: Record<string, object>, colors: Record<string, {variable: string}>}} options
 */
export function themeVariables(settings, { fonts, colors }) {
    const { typography } = settings;
    const heading = fonts[typography.heading_font];
    const variables = {
        '--font-display': heading?.stack,
        '--font-sans': fonts[typography.body_font]?.stack,
        '--font-mono': fonts[typography.nav_font]?.stack,
        '--heading-weight': String(typography.heading_weight),
        '--heading-leading': heading?.leading,
        '--heading-tracking': heading?.tracking,
        '--heading-case': typography.heading_case,
        '--body-weight': String(typography.body_weight),
        '--text-scale': String(typography.text_scale),
        '--heading-scale': String(typography.heading_scale),
    };

    Object.entries(colors).forEach(([key, color]) => {
        if (isHex(settings.colors[key])) {
            variables[color.variable] = settings.colors[key];
        }
    });

    if (isHex(settings.colors.primary)) {
        variables['--color-on-ember'] = readableTextOn(settings.colors.primary);
    }

    if (isHex(settings.colors.secondary)) {
        variables['--color-on-secondary'] = readableTextOn(settings.colors.secondary);
    }

    return Object.fromEntries(Object.entries(variables).filter(([, value]) => value !== undefined && value !== ''));
}

/**
 * The variables as a stylesheet for the public website's root element.
 */
export function themeStylesheet(variables) {
    const declarations = Object.entries(variables)
        .map(([name, value]) => `${name}:${value}`)
        .join(';');

    return `:root:not(.admin-ui){${declarations}}`;
}
