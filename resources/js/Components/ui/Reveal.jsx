import { motion } from 'framer-motion';

/*
 * Short travel and duration keep reveals crisp: when a fast scroll brings
 * several in at once they finish together instead of piling up.
 */
const offsets = {
    up: { y: 24 },
    down: { y: -24 },
    left: { x: 28 },
    right: { x: -28 },
    none: {},
};

/**
 * Fades and slides its children into view once they scroll into the viewport.
 */
export default function Reveal({ as = 'div', direction = 'up', delay = 0, duration = 0.7, amount = 0.2, className = '', children, ...props }) {
    const Component = motion[as];

    return (
        <Component
            initial={{ opacity: 0, ...offsets[direction] }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true, amount }}
            transition={{ duration, delay: Math.min(delay, 0.2), ease: [0.22, 1, 0.36, 1] }}
            className={className}
            {...props}
        >
            {children}
        </Component>
    );
}
