import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowDownRight, ArrowUpRight, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import HeroCamera from '../HeroCamera';
import Eyebrow from '../ui/Eyebrow';
import HandNote from '../ui/HandNote';
import Media from '../ui/Media';

const splitWords = (text) => (text ?? '').split(/\s+/).filter(Boolean);

/**
 * Running SMPTE-style timecode shown in the viewfinder overlay.
 */
function Timecode() {
    const [frames, setFrames] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => setFrames((current) => current + 1), 1000 / 24);

        return () => clearInterval(timer);
    }, []);

    const pad = (value) => String(value).padStart(2, '0');
    const seconds = Math.floor(frames / 24);

    return (
        <span className="tabular-nums">
            {pad(Math.floor(seconds / 3600))}:{pad(Math.floor(seconds / 60) % 60)}:{pad(seconds % 60)}:{pad(frames % 24)}
        </span>
    );
}

function Word({ children, index, className = '' }) {
    return (
        <span className="inline-block overflow-hidden pb-[0.06em] align-bottom">
            <motion.span
                className={`inline-block ${className}`}
                initial={{ y: '110%' }}
                animate={{ y: 0 }}
                transition={{ duration: 1, delay: 0.15 + index * 0.05, ease: [0.22, 1, 0.36, 1] }}
            >
                {children}
            </motion.span>
        </span>
    );
}

export default function Hero({ content, onPlay }) {
    const stageRef = useRef(null);
    const previewRef = useRef(null);
    const [cameraStatus, setCameraStatus] = useState(content.camera_enabled ? 'loading' : 'fallback');
    const isStatic = !content.camera_enabled || cameraStatus === 'fallback';
    const headlineWords = splitWords(content.headline);
    const highlightWords = splitWords(content.highlight);
    const capabilities = content.capabilities_enabled ? (content.capabilities ?? []) : [];

    // The camera owns the first frame on a clean background; the headline slides in as it moves aside.
    const { scrollYProgress: stageProgress } = useScroll({ target: stageRef, offset: ['start start', 'end end'] });
    const headlineOpacity = useTransform(stageProgress, [0.34, 0.6], [0, 1]);
    const headlineX = useTransform(stageProgress, [0.34, 0.6], [-48, 0]);
    const detailsOpacity = useTransform(stageProgress, [0.42, 0.68], [0, 1]);
    const detailsY = useTransform(stageProgress, [0.42, 0.68], [24, 0]);
    const detailsVisibility = useTransform(stageProgress, (value) => (value > 0.42 ? 'visible' : 'hidden'));
    const cueOpacity = useTransform(stageProgress, [0, 0.08], [1, 0]);

    const { scrollYProgress } = useScroll({ target: previewRef, offset: ['start end', 'end start'] });
    const imageScale = useTransform(scrollYProgress, [0, 1], [1.18, 1]);
    const cardRotate = useTransform(scrollYProgress, [0, 0.45], [6, 0]);

    return (
        <section aria-labelledby="hero-title" className={`relative ${content.reel_enabled || capabilities.length ? 'pb-20 lg:pb-28' : 'pb-8'}`}>
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ember/50 to-transparent" />
            </div>

            <div ref={stageRef} className={`relative ${isStatic ? '' : 'h-[200vh] lg:h-[230vh]'}`}>
                <div className={`${isStatic ? 'relative pt-32 pb-8 sm:pt-40' : 'sticky top-0 h-svh overflow-hidden'}`}>
                    <div className="relative mx-auto flex h-full max-w-[1440px] items-end px-5 pb-20 sm:px-8 lg:items-center lg:pt-16 lg:pb-0">
                        <div className="relative z-10 flex max-w-3xl flex-col items-start lg:max-w-[54%]">
                            <motion.div
                                style={isStatic ? undefined : { opacity: headlineOpacity, x: headlineX }}
                                className="flex flex-col items-start"
                            >
                                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
                                    {content.eyebrow && <Eyebrow>{content.eyebrow}</Eyebrow>}
                                </motion.div>

                                <h1 id="hero-title" className="headline mt-6 text-[length:calc(clamp(2.6rem,6.4vw,6.75rem)*var(--heading-scale,1))] text-bone">
                                    {headlineWords.map((word, index) => (
                                        <span key={word + index}>
                                            <Word index={index}>{word}</Word>{' '}
                                        </span>
                                    ))}
                                    {highlightWords.map((word, index) => (
                                        <span key={word + index}>
                                            <Word index={headlineWords.length + index} className="text-ember-ink">
                                                {word}
                                            </Word>{' '}
                                        </span>
                                    ))}
                                </h1>
                            </motion.div>

                            <motion.div
                                style={isStatic ? undefined : { opacity: detailsOpacity, y: detailsY, visibility: detailsVisibility }}
                                className="flex flex-col items-start"
                            >
                                {content.text && <p className="mt-6 max-w-xl text-base leading-relaxed whitespace-pre-line text-mist sm:text-lg">{content.text}</p>}

                                {(content.primary_label || content.secondary_label) && (
                                    <div className="mt-8 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
                                        {content.primary_label && (
                                            <a href={content.primary_link || '#contact'} className="btn-primary">
                                                {content.primary_label}
                                                <ArrowUpRight className="size-4" />
                                            </a>
                                        )}
                                        {content.secondary_label && (
                                            <a href={content.secondary_link || '#work'} className="btn-ghost">
                                                {content.secondary_label}
                                                <ArrowDownRight className="size-4" />
                                            </a>
                                        )}
                                    </div>
                                )}
                            </motion.div>
                        </div>
                    </div>

                    {content.camera_enabled && (
                        <HeroCamera
                            sectionRef={stageRef}
                            screenLines={{ top: headlineWords.slice(0, 4).join(' '), bottom: content.highlight }}
                            onStatusChange={setCameraStatus}
                        />
                    )}

                    {!isStatic && (
                        <motion.div
                            style={{ opacity: cueOpacity }}
                            className="eyebrow pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-mist lg:flex"
                            aria-hidden="true"
                        >
                            Scroll
                            <ArrowDown className="size-4 animate-bounce text-ember-ink" />
                        </motion.div>
                    )}
                </div>
            </div>

            {content.reel_enabled && (
            <div className="relative mx-auto flex max-w-[1440px] flex-col items-center px-5 sm:px-8">
                <div ref={previewRef} className="relative mt-16 w-full max-w-6xl sm:mt-20 [perspective:1600px]">
                    {content.reel_note && (
                    <HandNote arrow="down-right" className="absolute -top-14 left-0 hidden md:flex lg:-left-10">
                        {content.reel_note}
                    </HandNote>
                    )}

                    <motion.button
                        type="button"
                        onClick={onPlay}
                        style={{ rotateX: cardRotate }}
                        initial={{ opacity: 0, y: 60 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 1.1, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="group relative block aspect-[4/5] w-full overflow-hidden rounded-md border border-bone/10 bg-coal text-left shadow-[0_40px_120px_-30px_rgba(0,0,0,0.7)] sm:aspect-[16/9]"
                        aria-label="Play the studio showreel"
                    >
                        <motion.div className="absolute inset-0" style={{ scale: imageScale }}>
                            <Media
                                name={content.reel_image}
                                alt={content.reel_alt}
                                priority
                                sizes="(min-width: 1280px) 1152px, 100vw"
                                className="transition duration-700 group-hover:scale-[1.03]"
                            />
                        </motion.div>
                        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/10 to-ink/40" />

                        {/* Viewfinder overlay */}
                        <div className="pointer-events-none absolute inset-4 sm:inset-6" aria-hidden="true">
                            <span className="absolute top-0 left-0 size-6 border-t-2 border-l-2 border-bone/70" />
                            <span className="absolute top-0 right-0 size-6 border-t-2 border-r-2 border-bone/70" />
                            <span className="absolute bottom-0 left-0 size-6 border-b-2 border-l-2 border-bone/70" />
                            <span className="absolute right-0 bottom-0 size-6 border-r-2 border-b-2 border-bone/70" />
                            <div className="eyebrow absolute top-3 left-4 flex items-center gap-2 text-bone sm:top-4 sm:left-5">
                                <span className="size-2 animate-pulse rounded-full bg-ember" />
                                Rec
                            </div>
                            <div className="eyebrow absolute top-3 right-4 text-bone/80 sm:top-4 sm:right-5">
                                <Timecode />
                            </div>
                            <div className="eyebrow absolute bottom-3 left-4 hidden text-bone/70 sm:bottom-4 sm:left-5 sm:block">4K · 24 FPS · ISO 800</div>
                            <div className="eyebrow absolute right-4 bottom-3 hidden text-bone/70 sm:right-5 sm:bottom-4 sm:block">Showreel</div>
                        </div>

                        <span className="absolute inset-0 grid place-items-center">
                            <span className="relative flex items-center gap-4 rounded-full bg-ember py-3 pr-6 pl-3 text-on-ember shadow-[0_0_60px_10px_var(--glow-ember)] transition duration-500 group-hover:scale-105 group-hover:bg-ember-soft">
                                <span className="absolute inset-0 animate-ping rounded-full bg-ember/40 [animation-duration:2.4s]" aria-hidden="true" />
                                <span className="relative grid size-11 place-items-center rounded-full bg-ink text-bone">
                                    <Play className="ml-0.5 size-5 fill-current" />
                                </span>
                                <span className="eyebrow relative font-medium">{content.reel_label || 'Play showreel'}</span>
                            </span>
                        </span>
                    </motion.button>
                </div>
            </div>
            )}

            {capabilities.length > 0 && (
            <div className="relative mt-16 overflow-hidden border-y border-bone/10 py-5" aria-label="What we produce">
                <div className="flex w-max animate-marquee gap-10 hover:[animation-play-state:paused]">
                    {[...capabilities, ...capabilities].map((item, index) => (
                        <span key={item + index} className="flex items-center gap-10" aria-hidden={index >= capabilities.length}>
                            <span className="headline text-2xl text-bone/80 sm:text-3xl">{item}</span>
                            <span className="size-1.5 rotate-45 bg-ember" />
                        </span>
                    ))}
                </div>
            </div>
            )}
        </section>
    );
}
