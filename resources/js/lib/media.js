const LOCAL_PATH = '/images/studio';
const CLOUDINARY_PREFIX = 'cloudinary:';

/**
 * Widths (in px) generated for each kind of image.
 */
const WIDTHS = {
    portrait: [480, 900],
    wide: [800, 1600],
};

/**
 * Insert a Cloudinary transformation right after "/upload/" so any
 * transformations already present in the URL are chained after it.
 */
function cloudinaryUrl(baseUrl, transformation) {
    return baseUrl.replace('/image/upload/', `/image/upload/${transformation}/`);
}

function cloudinaryBase(value, cloudName) {
    if (value.startsWith(CLOUDINARY_PREFIX)) {
        if (!cloudName) {
            return null;
        }

        return `https://res.cloudinary.com/${cloudName}/image/upload/${value.slice(CLOUDINARY_PREFIX.length).replace(/^\/+/, '')}`;
    }

    if (value.includes('res.cloudinary.com') && value.includes('/image/upload/')) {
        return value;
    }

    return null;
}

/**
 * Whether a value is a hosted image (a link or a "cloudinary:" id) rather
 * than the name of a bundled image.
 */
export function isHostedImage(value) {
    return typeof value === 'string' && (value.startsWith(CLOUDINARY_PREFIX) || /^https?:\/\//.test(value));
}

/**
 * Resolve an image into responsive sources. The value is either a built-in
 * image name (optionally overridden in config/media.php), an ImgBB or other
 * https link, a Cloudinary link, "cloudinary:folder/id", or a path to a
 * file in the public folder such as "/logo.png".
 *
 * - Cloudinary: resized with f_auto/q_auto at two widths (portraits are
 *   face-cropped to 4:5).
 * - ImgBB or any other https link: used as-is.
 * - Built-in name: the bundled local image.
 *
 * Returns null when there is no image.
 */
export function resolveImage(name, media = {}, { portrait } = {}) {
    if (!name || typeof name !== 'string') {
        return null;
    }

    if (name.startsWith('/')) {
        return { src: name, small: name, srcSet: undefined, hosted: false };
    }

    const isPortrait = portrait ?? name.startsWith('portrait-');
    const [smallWidth, largeWidth] = isPortrait ? WIDTHS.portrait : WIDTHS.wide;
    const hosted = isHostedImage(name) ? name : media.images?.[name];

    if (hosted) {
        const cloudinary = cloudinaryBase(hosted, media.cloudinaryCloudName);

        if (cloudinary) {
            const crop = isPortrait ? 'c_fill,g_face,ar_4:5' : 'c_limit';
            const small = cloudinaryUrl(cloudinary, `f_auto,q_auto,${crop},w_${smallWidth}`);
            const large = cloudinaryUrl(cloudinary, `f_auto,q_auto,${crop},w_${largeWidth}`);

            return { src: large, small, srcSet: `${small} ${smallWidth}w, ${large} ${largeWidth}w`, hosted: true };
        }

        if (/^https?:\/\//.test(hosted)) {
            return { src: hosted, small: hosted, srcSet: undefined, hosted: true };
        }
    }

    const small = `${LOCAL_PATH}/${name}-sm.webp`;
    const large = `${LOCAL_PATH}/${name}-lg.webp`;

    return { src: large, small, srcSet: `${small} ${smallWidth}w, ${large} ${largeWidth}w`, hosted: false };
}
