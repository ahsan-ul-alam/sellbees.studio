import { motion } from 'framer-motion';

const arrows = {
    'down-left': 'M70 4 C 60 26, 40 40, 10 46 M10 46 L 22 36 M10 46 L 24 52',
    'down-right': 'M6 4 C 16 26, 36 40, 66 46 M66 46 L 54 36 M66 46 L 52 52',
    'up-right': 'M6 50 C 18 30, 38 14, 66 8 M66 8 L 52 4 M66 8 L 58 20',
    down: 'M38 2 C 30 18, 46 30, 38 50 M38 50 L 30 40 M38 50 L 46 41',
};

const noteVariants = {
    hidden: { opacity: 0, rotate: -6, scale: 0.9 },
    visible: { opacity: 1, rotate: -4, scale: 1, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};

const arrowVariants = {
    hidden: { pathLength: 0 },
    visible: { pathLength: 1, transition: { duration: 0.9, delay: 0.3 } },
};

/**
 * Handwritten red annotation with a hand-drawn arrow, echoing director's
 * notes scribbled on a storyboard.
 */
export default function HandNote({ children, arrow = 'down-left', className = '' }) {
    return (
        <motion.div
            variants={noteVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.6 }}
            className={`pointer-events-none flex flex-col items-start gap-1 font-hand text-xl leading-none text-ember-ink sm:text-2xl ${className}`}
            aria-hidden="true"
        >
            <span className="whitespace-nowrap">{children}</span>
            <svg viewBox="0 0 76 56" className="h-10 w-14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <motion.path d={arrows[arrow]} variants={arrowVariants} />
            </svg>
        </motion.div>
    );
}
