import { usePage } from '@inertiajs/react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Eyebrow from '../ui/Eyebrow';
import { resolveImage } from '@/lib/media';

const FLIGHT_SECONDS = 48;
const pad = (value) => String(value).padStart(2, '0');
const CHAPTERS_START = 0.05;
const CHAPTERS_END = 0.88;
const END_START = 0.9;

/**
 * Spread the scene captions evenly along the flight, leaving a short gap between them.
 */
function withRanges(chapters) {
    const span = (CHAPTERS_END - CHAPTERS_START) / Math.max(1, chapters.length);
    const gap = Math.min(0.02, span * 0.1);

    return chapters.map((chapter, index) => ({
        ...chapter,
        scene: pad(index + 1),
        range: [CHAPTERS_START + index * span, CHAPTERS_START + (index + 1) * span - gap],
    }));
}

function Chapter({ progress, chapter, index }) {
    const [start, end] = chapter.range;
    const fade = Math.min(0.04, (end - start) / 4);
    const keyframes = [start, start + fade, end - fade, end];
    // Opacity and position only: both run on the GPU, so captions stay smooth over the 3D scene
    // (an animated blur filter was repainted on every scroll frame).
    const opacity = useTransform(progress, keyframes, [0, 1, 1, 0]);
    const y = useTransform(progress, keyframes, [48, 0, 0, -48]);
    const visibility = useTransform(opacity, (value) => (value > 0.001 ? 'visible' : 'hidden'));
    const isRight = index % 2 === 1;

    return (
        <motion.div
            style={{ opacity, y, visibility }}
            className={`pointer-events-none absolute inset-x-5 bottom-28 flex sm:inset-x-10 sm:bottom-32 ${isRight ? 'sm:justify-end sm:text-right' : ''}`}
        >
            <div className="flex max-w-xl flex-col gap-4">
                <p className="eyebrow text-ember-ink">
                    Scene {chapter.scene}
                    {chapter.label ? ` — ${chapter.label}` : ''}
                </p>
                <h3 className="headline text-[length:calc(clamp(2.5rem,6.5vw,5.5rem)*var(--heading-scale,1))] text-bone [text-shadow:0_4px_40px_color-mix(in_srgb,var(--color-ink)_90%,transparent)]">{chapter.title}</h3>
                {chapter.text && <p className="max-w-md text-base leading-relaxed whitespace-pre-line text-bone/80 sm:text-lg">{chapter.text}</p>}
            </div>
        </motion.div>
    );
}

function Corner({ className }) {
    return <span className={`absolute size-6 border-bone/50 sm:size-8 ${className}`} aria-hidden="true" />;
}

/**
 * Pinned, scroll-driven Three.js scene: the camera flies through a corridor
 * of storyboard frames while the HUD reads out focal length and timecode.
 */
export default function CameraFlight({ id, content }) {
    const { media } = usePage().props;
    const chapters = withRanges(content.chapters ?? []);
    const frames = content.frames?.length ? content.frames : [{ word: content.title || 'Action', shot: 'Wide', photo: '' }];
    const flightRef = useRef({ media, chapters, frames });
    const sectionRef = useRef(null);
    const stageRef = useRef(null);
    const canvasHostRef = useRef(null);
    const sceneLabelRef = useRef(null);
    const focalRef = useRef(null);
    const timecodeRef = useRef(null);
    const progressBarRef = useRef(null);
    const [status, setStatus] = useState('idle');

    const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
    // Hold the intro briefly, then clear it before Scene 01 starts so the two never overlap.
    const introOpacity = useTransform(scrollYProgress, [0, 0.015, CHAPTERS_START - 0.004], [1, 1, 0]);
    const introScale = useTransform(scrollYProgress, [0, 0.015, CHAPTERS_START - 0.004], [1, 1, 1.06]);
    const introVisibility = useTransform(introOpacity, (value) => (value > 0.001 ? 'visible' : 'hidden'));
    const letterbox = useTransform(scrollYProgress, [0, 0.08, 0.92, 1], ['0vh', '7vh', '7vh', '0vh']);
    const endOpacity = useTransform(scrollYProgress, [END_START, END_START + 0.05], [0, 1]);
    const endY = useTransform(scrollYProgress, [END_START, END_START + 0.05], [40, 0]);
    const endVisibility = useTransform(scrollYProgress, (value) => (value > END_START ? 'visible' : 'hidden'));

    useEffect(() => {
        const section = sectionRef.current;
        const stage = stageRef.current;
        const host = canvasHostRef.current;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let flight = null;
        let isBooted = false;
        let isVisible = false;
        let isCancelled = false;
        let lastScene = null;
        const { chapters: flightChapters } = flightRef.current;

        const getProgress = () => {
            const rect = section.getBoundingClientRect();
            const distance = rect.height - window.innerHeight;

            return distance > 0 ? Math.min(1, Math.max(0, -rect.top / distance)) : 0;
        };

        const onFrame = ({ progress, focalLength }) => {
            const chapter = flightChapters.find(({ range }) => progress >= range[0] && progress <= range[1]);
            const sceneLabel = chapter ? `SC ${chapter.scene}` : progress > END_START ? 'END' : 'SC 00';

            if (sceneLabel !== lastScene && sceneLabelRef.current) {
                sceneLabelRef.current.textContent = sceneLabel;
                lastScene = sceneLabel;
            }

            const seconds = progress * FLIGHT_SECONDS;
            if (timecodeRef.current) {
                timecodeRef.current.textContent = `00:00:${pad(Math.floor(seconds))}:${pad(Math.floor((seconds % 1) * 24))}`;
            }
            if (focalRef.current) {
                focalRef.current.textContent = `${Math.round(focalLength)}mm`;
            }
            if (progressBarRef.current) {
                progressBarRef.current.style.transform = `scaleX(${progress})`;
            }
        };

        const boot = async () => {
            isBooted = true;

            try {
                const { createCameraFlight } = await import('@/lib/cameraFlight');
                const { media: currentMedia, frames: flightFrames } = flightRef.current;
                const photos = flightFrames.map((frame) => resolveImage(frame.photo, currentMedia)?.small ?? null);

                if (isCancelled) {
                    return;
                }

                const canvas = document.createElement('canvas');
                canvas.className = 'block h-full w-full';
                host.appendChild(canvas);

                const created = await createCameraFlight({ canvas, frames: flightFrames, photos, getProgress, onFrame, reducedMotion });

                if (isCancelled) {
                    created.dispose();
                    canvas.remove();

                    return;
                }

                flight = created;
                const { width, height } = stage.getBoundingClientRect();
                flight.resize(width, height);
                setStatus('ready');

                if (isVisible) {
                    flight.start();
                }
            } catch (error) {
                console.warn('Camera flight is unavailable, showing the static fallback.', error);
                host.replaceChildren();

                if (!isCancelled) {
                    setStatus('fallback');
                }
            }
        };

        const visibilityObserver = new IntersectionObserver(
            ([entry]) => {
                isVisible = entry.isIntersecting;

                if (isVisible && !isBooted) {
                    boot();
                }

                if (isVisible) {
                    flight?.start();
                } else {
                    flight?.stop();
                }
            },
            { rootMargin: '50% 0px' },
        );
        visibilityObserver.observe(section);

        const resizeObserver = new ResizeObserver(([entry]) => {
            flight?.resize(entry.contentRect.width, entry.contentRect.height);
        });
        resizeObserver.observe(stage);

        const hasFinePointer = window.matchMedia('(pointer: fine)').matches && !reducedMotion;
        const onPointerMove = (event) => {
            flight?.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
        };

        if (hasFinePointer) {
            window.addEventListener('pointermove', onPointerMove, { passive: true });
        }

        return () => {
            isCancelled = true;
            visibilityObserver.disconnect();
            resizeObserver.disconnect();
            window.removeEventListener('pointermove', onPointerMove);
            flight?.dispose();
            host.replaceChildren();
        };
    }, []);

    return (
        <section id={id} ref={sectionRef} aria-labelledby="flight-title" className="relative h-[420vh] bg-ink sm:h-[480vh]">
            <div ref={stageRef} className="sticky top-0 h-svh w-full overflow-hidden">
                {/* Shown while the 3D scene loads, or instead of it without WebGL. */}
                <div
                    className={`absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,color-mix(in_srgb,var(--color-ember)_8%,transparent),transparent_60%),linear-gradient(to_bottom,var(--color-coal),var(--color-ink))] transition-opacity duration-1000 ${
                        status === 'ready' ? 'opacity-0' : 'opacity-100'
                    }`}
                    aria-hidden="true"
                />
                <div ref={canvasHostRef} className="absolute inset-0" aria-hidden="true" />

                {/* Lens vignette and animated letterbox bars. */}
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,color-mix(in_srgb,var(--color-ink)_85%,transparent)_100%)]" aria-hidden="true" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-ink/85 via-ink/40 to-transparent" aria-hidden="true" />
                <motion.div style={{ height: letterbox }} className="pointer-events-none absolute inset-x-0 top-0 bg-ink" aria-hidden="true" />
                <motion.div style={{ height: letterbox }} className="pointer-events-none absolute inset-x-0 bottom-0 bg-ink" aria-hidden="true" />

                {/* Viewfinder HUD. */}
                <div className="pointer-events-none absolute inset-x-4 top-22 bottom-6 sm:inset-x-8 sm:top-26 sm:bottom-8" aria-hidden="true">
                    <Corner className="top-0 left-0 border-t-2 border-l-2" />
                    <Corner className="top-0 right-0 border-t-2 border-r-2" />
                    <Corner className="bottom-0 left-0 border-b-2 border-l-2" />
                    <Corner className="right-0 bottom-0 border-r-2 border-b-2" />

                    <div className="eyebrow absolute top-3 left-4 flex items-center gap-3 text-[10px] text-bone/80 sm:top-4 sm:left-6 sm:text-xs">
                        <span className="flex items-center gap-2">
                            <span className="size-2 animate-pulse rounded-full bg-ember" />
                            Rec
                        </span>
                        <span ref={sceneLabelRef} className="text-ember-ink">
                            SC 00
                        </span>
                    </div>
                    <div className="eyebrow absolute top-3 right-4 flex items-center gap-3 text-[10px] text-bone/80 sm:top-4 sm:right-6 sm:text-xs">
                        <span ref={focalRef}>35mm</span>
                        <span className="hidden sm:inline">f/2.8</span>
                        <span ref={timecodeRef} className="tabular-nums">
                            00:00:00:00
                        </span>
                    </div>
                    <div className="absolute inset-x-4 bottom-4 flex items-center gap-4 sm:inset-x-6 sm:bottom-5">
                        <span className="eyebrow hidden text-[10px] text-mist sm:inline">Flight</span>
                        <span className="relative h-px flex-1 overflow-hidden bg-bone/15">
                            <span ref={progressBarRef} className="absolute inset-0 origin-left scale-x-0 bg-ember" />
                        </span>
                        <span className="eyebrow hidden text-[10px] text-mist sm:inline">2.39 : 1</span>
                    </div>
                </div>

                {/* Intro title. */}
                <motion.div style={{ opacity: introOpacity, scale: introScale, visibility: introVisibility }} className="pointer-events-none absolute inset-0 grid place-items-center px-5 text-center">
                    {/* Soft wash so the title stays readable over passing frames, strongest on narrow screens. */}
                    <div
                        className="absolute inset-0 bg-[radial-gradient(ellipse_75%_45%_at_center,color-mix(in_srgb,var(--color-ink)_80%,transparent)_0%,transparent_100%)] sm:bg-[radial-gradient(ellipse_55%_40%_at_center,color-mix(in_srgb,var(--color-ink)_55%,transparent)_0%,transparent_100%)]"
                        aria-hidden="true"
                    />
                    <div className="relative flex max-w-4xl flex-col items-center gap-6">
                        {content.eyebrow && <Eyebrow>{content.eyebrow}</Eyebrow>}
                        <h2 id="flight-title" className="headline text-[length:calc(clamp(3rem,10vw,8.5rem)*var(--heading-scale,1))] text-bone [text-shadow:0_6px_60px_color-mix(in_srgb,var(--color-ink)_90%,transparent)]">
                            {content.title}
                        </h2>
                        <p className="max-w-lg text-base leading-relaxed text-bone/85 [text-shadow:0_2px_18px_var(--color-ink)] sm:text-lg sm:text-bone/75">{content.intro}</p>
                        <span className="eyebrow mt-4 flex flex-col items-center gap-3 text-mist">
                            Scroll
                            <ArrowDown className="size-4 animate-bounce text-ember-ink" />
                        </span>
                    </div>
                </motion.div>

                {chapters.map((chapter, index) => (
                    <Chapter key={chapter.scene} progress={scrollYProgress} chapter={chapter} index={index} />
                ))}

                {/* End card. */}
                <motion.div style={{ opacity: endOpacity, y: endY, visibility: endVisibility }} className="absolute inset-0 grid place-items-center px-5 text-center">
                    <div className="flex flex-col items-center gap-8">
                        <h3 className="headline text-[length:calc(clamp(3rem,10vw,8.5rem)*var(--heading-scale,1))] text-bone [text-shadow:0_6px_60px_color-mix(in_srgb,var(--color-ink)_90%,transparent)]">{content.end_title}</h3>
                        {content.end_cta_label && (
                            <a href={content.end_cta_link || '#contact'} className="btn-primary">
                                {content.end_cta_label}
                                <ArrowUpRight className="size-4" />
                            </a>
                        )}
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
