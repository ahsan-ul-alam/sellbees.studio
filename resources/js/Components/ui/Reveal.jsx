import { motion } from 'framer-motion';

const offsets = {
    up: { y: 40 },
    down: { y: -40 },
    left: { x: 48 },
    right: { x: -48 },
    none: {},
};

/**
 * Fades and slides its children into view once they scroll into the viewport.
 */
export default function Reveal({ as = 'div', direction = 'up', delay = 0, duration = 0.9, amount = 0.25, className = '', children, ...props }) {
    const Component = motion[as];

    return (
        <Component
            initial={{ opacity: 0, ...offsets[direction] }}
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true, amount }}
            transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
            className={className}
            {...props}
        >
            {children}
        </Component>
    );
}
