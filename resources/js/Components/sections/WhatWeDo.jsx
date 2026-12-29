import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useState } from 'react';
import HandNote from '../ui/HandNote';
import Media from '../ui/Media';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { selectService } from '@/lib/selectService';

function ServiceRow({ service, index, total, labels }) {
    const [expanded, setExpanded] = useState(false);
    const isReversed = index % 2 === 1;
    const panelId = `service-panel-${index}`;
    const number = String(index + 1).padStart(2, '0');
    const tags = service.tags ?? [];

    return (
        <article className="group relative grid items-center gap-0 lg:grid-cols-12">
            <Reveal
                direction={isReversed ? 'left' : 'right'}
                className={`relative aspect-[16/10] overflow-hidden rounded-md border border-bone/10 lg:col-span-7 lg:row-start-1 ${isReversed ? 'lg:col-start-6' : 'lg:col-start-1'}`}
            >
                <Media
                    name={service.image}
                    alt={service.alt}
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    className="transition duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-ink/80 via-ink/10 to-transparent" />
                <span className="headline absolute bottom-3 left-5 text-[5.5rem] text-bone/15 sm:text-[8rem]" aria-hidden="true">
                    {number}
                </span>
            </Reveal>

            <Reveal
                delay={0.15}
                className={`relative z-10 -mt-14 mx-3 rounded-md border border-bone/10 bg-coal/95 p-6 shadow-2xl shadow-black/60 backdrop-blur sm:mx-8 sm:p-8 lg:col-span-6 lg:mx-0 lg:mt-0 ${
                    isReversed ? 'lg:col-start-1 lg:row-start-1 lg:-mr-24' : 'lg:col-start-7 lg:row-start-1 lg:-ml-24'
                }`}
            >
                <div className="flex items-center justify-between gap-4">
                    <span className="eyebrow rounded-full border border-ember/30 bg-oxblood/40 px-3 py-1 text-ember-ink">{service.category}</span>
                    <span className="eyebrow text-mist">
                        {number} / {String(total).padStart(2, '0')}
                    </span>
                </div>
                <h3 className="headline mt-5 text-[length:calc(clamp(2rem,3.6vw,3rem)*var(--heading-scale,1))] text-bone">{service.title}</h3>
                <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-mist sm:text-base">{service.description}</p>

                <button
                    type="button"
                    onClick={() => setExpanded((current) => !current)}
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    className="eyebrow mt-6 inline-flex items-center gap-2 text-bone transition hover:text-ember-ink"
                >
                    {labels.explore}
                    <Plus className={`size-4 text-ember-ink transition duration-300 ${expanded ? 'rotate-45' : ''}`} />
                </button>

                <AnimatePresence initial={false}>
                    {expanded && (
                        <motion.div
                            id={panelId}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                        >
                            <div className="mt-5 flex flex-col gap-5 border-t border-bone/10 pt-5">
                                <div>
                                    <p className="eyebrow text-mist">{labels.included}</p>
                                    <ul className="mt-3 flex flex-wrap gap-2">
                                        {tags.map((tag, tagIndex) => (
                                            <li key={tagIndex} className="eyebrow rounded-sm border border-bone/15 bg-ink/60 px-3 py-1.5 text-[10px] text-bone/80">
                                                {tag}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <button type="button" onClick={() => selectService(service.inquiry_service)} className="btn-primary self-start px-5 py-3">
                                    {labels.start}
                                    <ArrowUpRight className="size-4" />
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </Reveal>
        </article>
    );
}

export default function WhatWeDo({ id, content }) {
    const services = content.items ?? [];
    const labels = { explore: content.explore_label, included: content.included_label, start: content.start_label };

    return (
        <section id={id} aria-labelledby="services-title" className="relative py-24 sm:py-32">

            <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8">
                <SectionHeading id="services-title" eyebrow={content.eyebrow} title={content.title} highlight={content.highlight}>
                    {content.intro}
                </SectionHeading>

                <div className="relative mx-auto mt-20 flex max-w-6xl flex-col gap-20 sm:gap-28">
                    {content.hand_note && (
                        <HandNote arrow="down" className="absolute -top-16 right-2 hidden lg:flex">
                            {content.hand_note}
                        </HandNote>
                    )}
                    {services.map((service, index) => (
                        <ServiceRow key={index} service={service} index={index} total={services.length} labels={labels} />
                    ))}
                </div>

                {(content.footer_note || content.cta_label) && (
                    <Reveal className="mt-20 flex flex-col items-center gap-4 text-center">
                        {content.footer_note && <p className="font-hand text-2xl text-ember-ink">{content.footer_note}</p>}
                        {content.cta_label && (
                            <a href={content.cta_link || '#contact'} className="btn-primary">
                                {content.cta_label}
                                <ArrowUpRight className="size-4" />
                            </a>
                        )}
                    </Reveal>
                )}
            </div>
        </section>
    );
}
