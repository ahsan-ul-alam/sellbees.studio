import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

const easeOutExpo = (progress) => (progress >= 1 ? 1 : 1 - Math.pow(2, -10 * progress));

/**
 * Counts up from zero to `value` the first time it scrolls into view.
 */
export default function AnimatedCounter({ value, suffix = '', duration = 2, className = '' }) {
    const ref = useRef(null);
    const [isInView, setIsInView] = useState(false);
    const prefersReducedMotion = useReducedMotion();
    const [display, setDisplay] = useState(0);

    useEffect(() => {
        const element = ref.current;

        if (!element || isInView) {
            return undefined;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.5 },
        );

        observer.observe(element);

        return () => observer.disconnect();
    }, [isInView]);

    useEffect(() => {
        if (!isInView) {
            return undefined;
        }

        if (prefersReducedMotion) {
            setDisplay(value);

            return undefined;
        }

        let frame;
        const start = performance.now();

        const tick = (now) => {
            const progress = Math.min((now - start) / (duration * 1000), 1);
            setDisplay(Math.round(easeOutExpo(progress) * value));

            if (progress < 1) {
                frame = requestAnimationFrame(tick);
            }
        };

        frame = requestAnimationFrame(tick);

        return () => cancelAnimationFrame(frame);
    }, [isInView, value, duration, prefersReducedMotion]);

    return (
        <span ref={ref} className={`tabular-nums ${className}`}>
            {display.toLocaleString()}
            {suffix}
        </span>
    );
}
