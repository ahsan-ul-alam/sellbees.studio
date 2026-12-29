import Eyebrow from './Eyebrow';
import Reveal from './Reveal';

/**
 * Centered section header: eyebrow label, two-line condensed headline with
 * an optional red-highlighted second line, and supporting copy.
 */
export default function SectionHeading({ eyebrow, title, highlight, children, align = 'center', className = '', id }) {
    const alignment = align === 'center' ? 'items-center text-center mx-auto' : 'items-start text-left';

    return (
        <Reveal className={`flex max-w-4xl flex-col gap-6 ${alignment} ${className}`}>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            <h2 id={id} className="headline text-[length:calc(clamp(2.6rem,7vw,5.75rem)*var(--heading-scale,1))] text-bone">
                {title}
                {highlight && (
                    <>
                        <br />
                        <span className="text-ember-ink">{highlight}</span>
                    </>
                )}
            </h2>
            {children && <div className="eyebrow max-w-xl leading-relaxed text-mist normal-case tracking-[0.08em] sm:text-xs">{children}</div>}
        </Reveal>
    );
}
