import { motion, useScroll, useSpring } from 'framer-motion';
import { Check } from 'lucide-react';
import { useRef } from 'react';
import HandNote from '../ui/HandNote';
import Media from '../ui/Media';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';

function ProcessStep({ step, index, isLast }) {
    const isReversed = index % 2 === 1;
    const number = String(index + 1).padStart(2, '0');

    return (
        <li className="relative grid gap-6 pl-12 lg:grid-cols-2 lg:gap-24 lg:pl-0">
            {/* Timeline node */}
            <span
                className={`absolute top-2 left-0 z-10 grid size-9 place-items-center rounded-full border text-[11px] font-medium lg:left-1/2 lg:-translate-x-1/2 ${
                    isLast ? 'border-ember bg-ember text-on-ember shadow-[0_0_30px_6px_var(--glow-ember)]' : 'border-ember/60 bg-ink text-ember-ink'
                }`}
                aria-hidden="true"
            >
                <span className="font-mono">{number}</span>
            </span>

            <Reveal
                direction={isReversed ? 'left' : 'right'}
                className={`relative aspect-[16/10] overflow-hidden rounded-md border border-bone/10 ${isReversed ? 'lg:order-2' : ''}`}
            >
                <Media name={step.image} alt={step.alt} sizes="(min-width: 1024px) 45vw, 100vw" className="grayscale-[25%]" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                <span className="eyebrow absolute bottom-4 left-4 rounded-full bg-ink/70 px-3 py-1 text-bone backdrop-blur">Stage {number}</span>
            </Reveal>

            <Reveal
                delay={0.1}
                className={`flex flex-col justify-center gap-4 rounded-md ${isReversed ? 'lg:order-1 lg:items-end lg:text-right' : ''} ${
                    isLast ? 'border border-ember/40 bg-oxblood/60 p-6 lg:p-8' : 'lg:p-2'
                }`}
            >
                <span className="headline text-7xl text-ember/25 sm:text-8xl" aria-hidden="true">
                    {number}
                </span>
                <h3 className="headline -mt-10 text-[length:calc(clamp(2.25rem,4vw,3.5rem)*var(--heading-scale,1))] text-bone sm:-mt-12">{step.title}</h3>
                <p className="max-w-md text-sm leading-relaxed whitespace-pre-line text-mist sm:text-base">{step.text}</p>
                <ul className={`flex flex-col gap-2 ${isReversed ? 'lg:items-end' : ''}`}>
                    {(step.points ?? []).map((point, pointIndex) => (
                        <li key={pointIndex} className="eyebrow flex items-center gap-2 text-bone/80">
                            <Check className="size-3.5 text-ember-ink" />
                            {point}
                        </li>
                    ))}
                </ul>
            </Reveal>
        </li>
    );
}

export default function ProductionProcess({ id, content }) {
    const steps = content.steps ?? [];
    const timelineRef = useRef(null);
    const { scrollYProgress } = useScroll({ target: timelineRef, offset: ['start 70%', 'end 60%'] });
    const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });

    return (
        <section id={id} aria-labelledby="process-title" className="relative py-24 sm:py-32">
            <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8">
                <SectionHeading id="process-title" eyebrow={content.eyebrow} title={content.title} highlight={content.highlight}>
                    {content.intro}
                </SectionHeading>

                <div ref={timelineRef} className="relative mx-auto mt-20 max-w-6xl">
                    <div className="absolute top-0 bottom-0 left-[17px] w-px bg-bone/10 lg:left-1/2" aria-hidden="true">
                        <motion.div className="h-full w-full origin-top bg-gradient-to-b from-ember via-ember to-ember-soft" style={{ scaleY: progress }} />
                    </div>

                    <ol className="flex flex-col gap-20 sm:gap-28">
                        {steps.map((step, index) => (
                            <ProcessStep key={index} step={step} index={index} isLast={index === steps.length - 1} />
                        ))}
                    </ol>
                </div>

                {content.hand_note && (
                    <div className="mt-16 flex justify-center">
                        <HandNote arrow="down">{content.hand_note}</HandNote>
                    </div>
                )}
            </div>
        </section>
    );
}
