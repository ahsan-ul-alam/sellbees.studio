import { usePage } from '@inertiajs/react';
import { resolveImage } from '@/lib/media';

/**
 * Responsive, lazily-loaded image. `name` is a built-in image name, an ImgBB
 * link, a Cloudinary link or "cloudinary:folder/id" (as set in /admin).
 * Pass `priority` for above-the-fold media and `portrait` to face-crop
 * Cloudinary images to 4:5. Renders a dark panel when there is no image.
 */
export default function Media({ name, alt = '', sizes = '100vw', priority = false, portrait, className = '', ...props }) {
    const { media } = usePage().props;
    const image = resolveImage(name, media, { portrait });

    if (!image) {
        return <div className={`block h-full w-full bg-coal ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined} />;
    }

    return (
        <img
            src={image.src}
            srcSet={image.srcSet}
            sizes={image.srcSet ? sizes : undefined}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            className={`block h-full w-full object-cover ${className}`}
            {...props}
        />
    );
}
