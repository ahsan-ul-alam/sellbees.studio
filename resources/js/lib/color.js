/**
 * WCAG 2.1 colour contrast for #rrggbb colours, matching
 * App\Support\ColorContrast on the server (which has the final say).
 */
export const DARK_TEXT = '#111111';
export const LIGHT_TEXT = '#ffffff';

export function isHex(color) {
    return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
}

/**
 * "ffc20e", "#FFC20E" -> "#ffc20e"; anything else is returned as typed.
 */
export function normalizeHex(value) {
    const color = String(value ?? '')
        .trim()
        .toLowerCase();

    return /^[0-9a-f]{6}$/.test(color) ? `#${color}` : color;
}

function rgb(hex) {
    return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

export function luminance(hex) {
    const [red, green, blue] = rgb(hex).map((channel) => {
        const value = channel / 255;

        return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(foreground, background) {
    const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);

    return (lighter + 0.05) / (darker + 0.05);
}

export function readableTextOn(background) {
    return contrastRatio(DARK_TEXT, background) >= contrastRatio(LIGHT_TEXT, background) ? DARK_TEXT : LIGHT_TEXT;
}

export function isLight(color) {
    return readableTextOn(color) === DARK_TEXT;
}

/**
 * The colour seen when foreground is drawn at strength (0–1) over background.
 */
export function mixHex(foreground, background, strength) {
    const front = rgb(foreground);
    const back = rgb(background);

    return `#${front
        .map((channel, index) =>
            Math.round(channel * strength + back[index] * (1 - strength))
                .toString(16)
                .padStart(2, '0'),
        )
        .join('')}`;
}
