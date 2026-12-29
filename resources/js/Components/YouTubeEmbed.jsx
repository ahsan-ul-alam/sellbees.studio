import { Play } from 'lucide-react';
import { useState } from 'react';
import Media from './ui/Media';
import { youtubeEmbedUrl, youtubeId, youtubeThumbnail } from '@/lib/youtube';

/**
 * Click-to-play YouTube embed. Shows a poster (a configured image, or the
 * video's YouTube thumbnail) and only loads the player once it is clicked,
 * so the page stays fast. Renders nothing for a missing or non-YouTube link.
 */
export default function YouTubeEmbed({ url, title, poster, className = '' }) {
    const [playing, setPlaying] = useState(false);
    const videoId = youtubeId(url);

    if (!videoId) {
        return null;
    }

    return (
        <div className={`relative aspect-video w-full overflow-hidden rounded-md border border-bone/10 bg-ink ${className}`}>
            {playing ? (
                <iframe
                    src={youtubeEmbedUrl(videoId)}
                    title={title}
                    className="absolute inset-0 h-full w-full"
                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                />
            ) : (
                <button type="button" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`} className="group absolute inset-0 block text-left">
                    {poster ? (
                        <Media name={poster} alt="" sizes="(min-width: 1024px) 1100px, 100vw" className="transition duration-700 group-hover:scale-105" />
                    ) : (
                        <img src={youtubeThumbnail(videoId)} alt="" loading="lazy" className="block h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                    )}
                    <span className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
                    <span className="absolute inset-0 grid place-items-center">
                        <span className="grid size-18 place-items-center rounded-full bg-ember text-on-ember shadow-[0_0_60px_10px_var(--glow-ember)] transition group-hover:scale-110">
                            <Play className="ml-1 size-7 fill-current" />
                        </span>
                    </span>
                    <span className="eyebrow absolute bottom-5 left-5 text-bone/80">Watch the film</span>
                </button>
            )}
        </div>
    );
}
