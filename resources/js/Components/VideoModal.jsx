import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import Media from './ui/Media';
import Modal from './ui/Modal';
import { youtubeEmbedUrl, youtubeId } from '@/lib/youtube';

const reelFrames = [
    { image: 'hero-studio-shoot', caption: 'Studio commercial' },
    { image: 'reel-film-strip', caption: 'Film & finishing' },
    { image: 'reel-drone', caption: 'Aerial unit' },
    { image: 'reel-lens-neon', caption: 'Cinema glass' },
    { image: 'reel-wedding', caption: 'Event & story' },
    { image: 'intro-camera-bw', caption: 'Product stills' },
];

/**
 * Image reel used until a real showreel URL is set in the admin panel.
 */
function PlaceholderReel() {
    const [index, setIndex] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => setIndex((current) => (current + 1) % reelFrames.length), 2600);

        return () => clearInterval(timer);
    }, []);

    const frame = reelFrames[index];

    return (
        <div className="relative h-full w-full overflow-hidden bg-ink">
            <AnimatePresence mode="popLayout">
                <motion.div
                    key={frame.image}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 1.12 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ opacity: { duration: 0.8 }, scale: { duration: 3.4, ease: 'linear' } }}
                >
                    <Media name={frame.image} alt="" sizes="90vw" />
                </motion.div>
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/40" />
            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-5 sm:p-8">
                <div className="flex items-end justify-between gap-4">
                    <p className="headline text-3xl text-bone sm:text-5xl">{frame.caption}</p>
                    <p className="eyebrow text-bone/60">
                        {String(index + 1).padStart(2, '0')} / {String(reelFrames.length).padStart(2, '0')}
                    </p>
                </div>
                <div className="flex gap-1.5">
                    {reelFrames.map((item, itemIndex) => (
                        <span key={item.image} className="h-0.5 flex-1 overflow-hidden bg-bone/15">
                            {itemIndex === index && (
                                <motion.span
                                    className="block h-full bg-ember"
                                    initial={{ width: '0%' }}
                                    animate={{ width: '100%' }}
                                    transition={{ duration: 2.6, ease: 'linear' }}
                                />
                            )}
                            {itemIndex < index && <span className="block h-full w-full bg-bone/50" />}
                        </span>
                    ))}
                </div>
                <p className="eyebrow text-[10px] text-mist">Placeholder reel — add a YouTube link to the hero section in the admin panel to play your showreel.</p>
            </div>
        </div>
    );
}

export default function VideoModal({ open, onClose, url, title = 'Studio showreel' }) {
    const videoId = youtubeId(url);

    return (
        <Modal open={open} onClose={onClose} label={title} className="max-w-6xl">
            <div className="relative aspect-video w-full overflow-hidden rounded-md border border-bone/10 bg-ink shadow-2xl shadow-ember/10">
                {videoId ? (
                    <iframe
                        src={youtubeEmbedUrl(videoId)}
                        title={title}
                        className="absolute inset-0 h-full w-full"
                        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                    />
                ) : (
                    <PlaceholderReel />
                )}
            </div>
        </Modal>
    );
}
