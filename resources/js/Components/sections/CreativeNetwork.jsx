import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import AnimatedCounter from '../ui/AnimatedCounter';
import HandNote from '../ui/HandNote';
import Media from '../ui/Media';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';

function Portrait({ name, alt, className = '', delay = 0 }) {
    if (!name) {
        return null;
    }

    return (
        <Reveal delay={delay} className={`aspect-[4/5] overflow-hidden rounded-md border border-bone/10 bg-coal ${className}`}>
            <Media name={name} alt={alt} portrait sizes="(min-width: 1024px) 160px, 33vw" className="grayscale transition duration-700 hover:grayscale-0" />
        </Reveal>
    );
}

export default function CreativeNetwork({ id, content }) {
    const [activeIndex, setActiveIndex] = useState(0);
    const networkRoles = content.roles ?? [];
    const networkCollage = content.collage ?? [];
    const stats = content.stats_enabled ? (content.stats ?? []) : [];
    const activeRole = networkRoles[activeIndex] ?? networkRoles[0];
    const portrait = (index, props = {}) => <Portrait name={networkCollage[index]} alt={content.collage_alt} {...props} />;

    return (
        <section id={id} aria-labelledby="team-title" className="relative overflow-hidden py-24 sm:py-32">
            <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8">
                <SectionHeading id="team-title" eyebrow={content.eyebrow} title={content.title} highlight={content.highlight}>
                    {content.intro}
                </SectionHeading>

                <div className="relative mx-auto mt-20 grid max-w-7xl gap-10 lg:grid-cols-12 lg:items-start lg:gap-8">
                    {content.hand_note && (
                        <HandNote arrow="down-right" className="absolute -top-14 left-0 hidden lg:flex">
                            {content.hand_note}
                        </HandNote>
                    )}

                    {/* Role selector, styled like a production roster */}
                    {networkRoles.length > 0 && (
                    <Reveal className="order-2 overflow-hidden rounded-md border border-bone/10 bg-coal lg:order-1 lg:col-span-4">
                        <div className="flex items-center justify-between border-b border-bone/10 px-5 py-4">
                            <p className="eyebrow text-bone">{content.roster_label}</p>
                            <span className="flex gap-1.5" aria-hidden="true">
                                <span className="size-2 rounded-full bg-ember" />
                                <span className="size-2 rounded-full bg-bone/20" />
                                <span className="size-2 rounded-full bg-bone/20" />
                            </span>
                        </div>
                        <ul className="flex flex-col p-2" role="tablist" aria-label="Creative roles">
                            {networkRoles.map((item, index) => {
                                const isActive = index === activeIndex;

                                return (
                                    <li key={index} role="presentation">
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={isActive}
                                            aria-controls="network-feature"
                                            onClick={() => setActiveIndex(index)}
                                            onMouseEnter={() => setActiveIndex(index)}
                                            className={`flex w-full items-center gap-4 rounded-sm px-3 py-3 text-left transition ${isActive ? 'bg-oxblood/70' : 'hover:bg-bone/5'}`}
                                        >
                                            <span className="size-11 shrink-0 overflow-hidden rounded-sm border border-bone/10">
                                                <Media name={item.image} alt="" portrait sizes="44px" className={isActive ? '' : 'grayscale'} />
                                            </span>
                                            <span className="flex min-w-0 flex-col gap-0.5">
                                                <span className={`headline text-xl ${isActive ? 'text-bone' : 'text-bone/70'}`}>{item.role}</span>
                                                <span className="truncate text-xs text-mist">{item.text}</span>
                                            </span>
                                            <ArrowUpRight className={`ml-auto size-4 shrink-0 transition ${isActive ? 'text-ember-ink' : 'text-bone/20'}`} />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </Reveal>
                    )}

                    {/* Portrait collage */}
                    <div className={`order-1 grid grid-cols-3 gap-3 lg:order-2 ${stats.length ? 'lg:col-span-5' : 'lg:col-span-8'}`}>
                        <div className="flex flex-col gap-3 pt-10">
                            {portrait(0)}
                            {portrait(1, { delay: 0.1 })}
                            {portrait(5, { delay: 0.2, className: 'hidden sm:block' })}
                        </div>
                        <div className="flex flex-col gap-3">
                            <div id="network-feature" role="tabpanel" className="relative aspect-[4/6] overflow-hidden rounded-md border border-ember/50 bg-coal shadow-[0_20px_60px_-20px_rgba(0,0,0,0.7)]">
                                <AnimatePresence mode="popLayout">
                                    {activeRole && (
                                    <motion.div
                                        key={activeIndex}
                                        className="absolute inset-0"
                                        initial={{ opacity: 0, scale: 1.08 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.5 }}
                                    >
                                        <Media name={activeRole.image} alt={`Representative portrait for ${activeRole.role}`} portrait sizes="(min-width: 1024px) 200px, 33vw" />
                                    </motion.div>
                                    )}
                                </AnimatePresence>
                                <div className="absolute inset-0 bg-gradient-to-t from-oxblood via-transparent to-transparent" />
                                <p className="headline absolute right-3 bottom-3 left-3 text-lg leading-tight text-bone sm:text-2xl">{activeRole?.role}</p>
                            </div>
                            {portrait(2, { delay: 0.15 })}
                        </div>
                        <div className="flex flex-col gap-3 pt-20">
                            {portrait(3, { delay: 0.1 })}
                            {portrait(4, { delay: 0.2 })}
                            {portrait(6, { delay: 0.3, className: 'hidden sm:block' })}
                        </div>
                    </div>

                    {/* Studio statistics */}
                    {stats.length > 0 && (
                    <div className="order-3 grid grid-cols-2 gap-px self-start overflow-hidden rounded-md border border-bone/10 bg-bone/10 lg:col-span-3 lg:grid-cols-1">
                        {stats.map((stat, index) => (
                            <Reveal key={index} delay={index * 0.1} className="flex flex-col gap-2 bg-ink p-5 sm:p-6">
                                <AnimatedCounter value={stat.value} suffix={stat.suffix} className="headline text-5xl text-bone sm:text-6xl" />
                                <span className="eyebrow text-mist">{stat.label}</span>
                                <span className="mt-1 h-px w-10 bg-ember" aria-hidden="true" />
                            </Reveal>
                        ))}
                    </div>
                    )}
                </div>
            </div>
        </section>
    );
}
