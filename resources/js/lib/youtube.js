const YOUTUBE_ID = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/;

/**
 * Extract the 11-character video ID from any YouTube link.
 */
export function youtubeId(url) {
    if (!url) {
        return null;
    }

    return url.match(YOUTUBE_ID)?.[1] ?? null;
}

/**
 * Privacy-enhanced embed URL for a YouTube video.
 */
export function youtubeEmbedUrl(id, { autoplay = true } = {}) {
    const params = new URLSearchParams({
        rel: '0',
        modestbranding: '1',
        playsinline: '1',
        ...(autoplay ? { autoplay: '1' } : {}),
    });

    return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

/**
 * YouTube's own thumbnail for a video, used when no poster is configured.
 */
export function youtubeThumbnail(id) {
    return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
