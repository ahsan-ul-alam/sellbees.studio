import { usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

const FOCUS_DELAY_MS = 350;

function Bracket({ className, isFocused }) {
    return <span className={`absolute size-7 transition-colors duration-300 sm:size-9 ${isFocused ? 'border-ember' : 'border-bone/60'} ${className}`} />;
}

/**
 * Three.js hand-held camera for the hero. Once loaded the lens pulls focus
 * and the autofocus brackets lock on, then it follows the hero's scroll.
 *
 * @param {{ sectionRef: React.RefObject<HTMLElement>, screenLines?: { top?: string, bottom?: string }, onStatusChange?: (status: string) => void }} props
 */
export default function HeroCamera({ sectionRef, screenLines, onStatusChange }) {
    const { media } = usePage().props;
    const modelUrlRef = useRef(media?.heroCameraModel ?? null);
    const screenLinesRef = useRef(screenLines ?? {});
    const hostRef = useRef(null);
    const reticleRef = useRef(null);
    const [status, setStatus] = useState('loading');
    const [isFocused, setIsFocused] = useState(false);
    const [reducedMotion] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    useEffect(() => {
        onStatusChange?.(status);
    }, [status, onStatusChange]);

    useEffect(() => {
        const section = sectionRef.current;
        const host = hostRef.current;
        let rig = null;
        let isVisible = true;
        let isCancelled = false;
        let focusTimer = null;

        const getProgress = () => {
            const rect = section.getBoundingClientRect();
            const distance = rect.height - window.innerHeight;

            return distance > 0 ? Math.min(1, Math.max(0, -rect.top / distance)) : 0;
        };

        const onFrame = ({ x, y, progress }) => {
            const reticle = reticleRef.current;

            if (reticle) {
                reticle.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
                reticle.style.opacity = String(Math.max(0, 1 - progress / 0.14));
            }
        };

        const boot = async () => {
            try {
                const { createHeroCamera } = await import('@/lib/heroCamera');

                if (isCancelled) {
                    return;
                }

                const canvas = document.createElement('canvas');
                canvas.className = 'block h-full w-full';
                host.appendChild(canvas);

                const created = await createHeroCamera({ canvas, modelUrl: modelUrlRef.current, screenLines: screenLinesRef.current, getProgress, onFrame, reducedMotion });

                if (isCancelled) {
                    created.dispose();
                    canvas.remove();

                    return;
                }

                rig = created;
                const { width, height } = host.getBoundingClientRect();
                rig.resize(width, height);
                setStatus('ready');

                if (isVisible) {
                    rig.start();
                }

                focusTimer = setTimeout(() => {
                    rig?.focusPull();
                    setIsFocused(true);
                }, FOCUS_DELAY_MS);
            } catch (error) {
                console.warn('Hero camera is unavailable, showing the static hero.', error);
                host.replaceChildren();

                if (!isCancelled) {
                    setStatus('fallback');
                }
            }
        };

        boot();

        const visibilityObserver = new IntersectionObserver(([entry]) => {
            isVisible = entry.isIntersecting;

            if (isVisible) {
                rig?.start();
            } else {
                rig?.stop();
            }
        });
        visibilityObserver.observe(section);

        const resizeObserver = new ResizeObserver(([entry]) => {
            rig?.resize(entry.contentRect.width, entry.contentRect.height);
        });
        resizeObserver.observe(host);

        const hasFinePointer = window.matchMedia('(pointer: fine)').matches && !reducedMotion;
        const onPointerMove = (event) => {
            rig?.setPointer((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
        };

        if (hasFinePointer) {
            window.addEventListener('pointermove', onPointerMove, { passive: true });
        }

        return () => {
            isCancelled = true;
            clearTimeout(focusTimer);
            visibilityObserver.disconnect();
            resizeObserver.disconnect();
            window.removeEventListener('pointermove', onPointerMove);
            rig?.dispose();
            host.replaceChildren();
        };
    }, [sectionRef, reducedMotion]);

    if (status === 'fallback') {
        return null;
    }

    return (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <motion.div
                ref={hostRef}
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: status === 'ready' ? 1 : 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.8 }}
            />

            {/* Autofocus reticle that locks onto the camera, then fades as the visitor scrolls. */}
            <div ref={reticleRef} className="absolute top-0 left-0 opacity-0 will-change-transform">
                <motion.div
                    className="relative size-56 sm:size-80 lg:size-[26rem]"
                    initial={{ scale: 1.35, opacity: 0 }}
                    animate={{ scale: isFocused ? 1 : 1.35, opacity: status === 'ready' ? 1 : 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
                >
                    <Bracket isFocused={isFocused} className="top-0 left-0 border-t-2 border-l-2" />
                    <Bracket isFocused={isFocused} className="top-0 right-0 border-t-2 border-r-2" />
                    <Bracket isFocused={isFocused} className="bottom-0 left-0 border-b-2 border-l-2" />
                    <Bracket isFocused={isFocused} className="right-0 bottom-0 border-r-2 border-b-2" />
                    <span className={`eyebrow absolute -bottom-8 left-0 flex items-center gap-2 text-[10px] ${isFocused ? 'text-ember-ink' : 'text-bone/60'}`}>
                        <span className={`size-1.5 rounded-full ${isFocused ? 'bg-ember' : 'animate-pulse bg-bone/60'}`} />
                        {isFocused ? 'AF-C · Focus locked' : 'AF-C · Focusing'}
                    </span>
                </motion.div>
            </div>
        </div>
    );
}
