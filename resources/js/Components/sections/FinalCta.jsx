import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import Eyebrow from '../ui/Eyebrow';
import HandNote from '../ui/HandNote';
import Media from '../ui/Media';
import Reveal from '../ui/Reveal';
import { pageLink } from '@/lib/links';

/**
 * Closing call to action. On pages other than home, pass `offPage` so
 * on-page anchors such as "#contact" point back to the home page.
 */
export default function FinalCta({ id, content, offPage = false }) {
    const sectionRef = useRef(null);
    const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] });
    const imageY = useTransform(scrollYProgress, [0, 1], ['-12%', '12%']);
    const href = offPage ? pageLink(content.button_link || '#contact') : content.button_link || '#contact';

    return (
        <section id={id} ref={sectionRef} aria-labelledby="cta-title" className="relative overflow-hidden py-28 sm:py-40">
            <motion.div className="absolute inset-[-12%_0] opacity-45" style={{ y: imageY }} aria-hidden="true">
                <Media name={content.background_image} alt="" sizes="100vw" />
            </motion.div>
            <div className="absolute inset-0 bg-gradient-to-b from-ink via-oxblood/60 to-ink" aria-hidden="true" />
            <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-ember/60 to-transparent" aria-hidden="true" />

            <div className="relative mx-auto flex max-w-[1440px] flex-col items-center gap-8 px-5 text-center sm:px-8">
                {content.eyebrow && (
                    <Reveal>
                        <Eyebrow>{content.eyebrow}</Eyebrow>
                    </Reveal>
                )}
                <Reveal delay={0.05}>
                    <h2 id="cta-title" className="headline max-w-5xl text-[length:calc(clamp(3rem,9vw,8rem)*var(--heading-scale,1))] text-bone">
                        {content.title}
                        {content.highlight && (
                            <>
                                <br />
                                <span className="text-ember-ink">{content.highlight}</span>
                            </>
                        )}
                    </h2>
                </Reveal>
                <Reveal delay={0.15} className="flex flex-col items-center gap-6">
                    {content.button_label && (
                        <a href={href} className="btn-primary px-8 py-5 text-xs">
                            {content.button_label}
                            <ArrowUpRight className="size-4" />
                        </a>
                    )}
                    {content.hand_note && <HandNote arrow="up-right">{content.hand_note}</HandNote>}
                </Reveal>
            </div>
        </section>
    );
}
