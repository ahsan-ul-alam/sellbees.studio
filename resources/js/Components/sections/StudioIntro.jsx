import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import Eyebrow from '../ui/Eyebrow';
import HandNote from '../ui/HandNote';
import Media from '../ui/Media';
import Reveal from '../ui/Reveal';

function CollageCard({ item, progress, speed, className = '', imageClassName = '', sizes }) {
    const y = useTransform(progress, [0, 1], [speed, -speed]);

    return (
        <motion.figure style={{ y }} className={`absolute overflow-hidden rounded-md border border-bone/10 bg-coal shadow-2xl shadow-black/60 ${className}`}>
            <Media name={item.image} alt={item.alt} sizes={sizes} className={imageClassName} />
        </motion.figure>
    );
}

export default function StudioIntro({ id, content }) {
    const introCollage = {
        main: { image: content.main_image, alt: content.main_alt },
        secondary: { image: content.secondary_image, alt: content.secondary_alt },
        detail: { image: content.detail_image, alt: content.detail_alt },
        accent: { image: content.accent_image, alt: content.accent_alt },
        crew: { image: content.crew_image, alt: content.crew_alt },
    };
    const pillars = content.pillars ?? [];
    const collageRef = useRef(null);
    const { scrollYProgress } = useScroll({ target: collageRef, offset: ['start end', 'end start'] });

    return (
        <section id={id} aria-labelledby="about-title" className="relative overflow-hidden py-24 sm:py-32">
            <p className="ghost-text absolute top-24 left-1/2 -translate-x-1/2 text-[30vw] whitespace-nowrap lg:text-[22rem]" aria-hidden="true">
                {content.ghost_word}
            </p>

            <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8">
                <Reveal className="mx-auto flex max-w-4xl flex-col items-center gap-6 text-center">
                    {content.eyebrow && <Eyebrow>{content.eyebrow}</Eyebrow>}
                    <h2 id="about-title" className="headline text-[length:calc(clamp(2.75rem,8vw,6.5rem)*var(--heading-scale,1))] text-bone">
                        {content.title}
                        {content.highlight && (
                            <>
                                <br />
                                <span className="text-ember-ink">{content.highlight}</span>
                            </>
                        )}
                    </h2>
                    {content.intro && <p className="max-w-2xl text-base leading-relaxed whitespace-pre-line text-mist sm:text-lg">{content.intro}</p>}
                </Reveal>

                {/* Desktop: overlapping editorial collage */}
                <div ref={collageRef} className="relative mx-auto mt-20 hidden h-[720px] max-w-6xl lg:block">
                    <CollageCard item={introCollage.main} progress={scrollYProgress} speed={30} sizes="640px" className="top-0 left-0 z-10 aspect-[4/3] w-[54%] -rotate-2" />
                    <CollageCard
                        item={introCollage.secondary}
                        progress={scrollYProgress}
                        speed={70}
                        sizes="560px"
                        imageClassName="grayscale contrast-125"
                        className="top-[30%] right-0 z-20 aspect-[4/3] w-[47%] rotate-2"
                    />
                    <CollageCard item={introCollage.accent} progress={scrollYProgress} speed={110} sizes="300px" className="top-[2%] right-[8%] z-0 aspect-square w-[22%] rotate-3" />
                    <CollageCard
                        item={introCollage.detail}
                        progress={scrollYProgress}
                        speed={90}
                        sizes="320px"
                        className="bottom-[2%] left-[6%] z-20 aspect-[4/3] w-[26%] -rotate-3"
                    />
                    <CollageCard
                        item={introCollage.crew}
                        progress={scrollYProgress}
                        speed={50}
                        sizes="360px"
                        imageClassName="grayscale"
                        className="bottom-[-2%] left-[36%] z-30 aspect-[3/4] w-[22%] rotate-1"
                    />

                    {content.hand_note && (
                        <HandNote arrow="down-left" className="absolute top-[9%] left-[55.5%] z-40">
                            {content.hand_note}
                        </HandNote>
                    )}
                    {content.badge && (
                        <div className="absolute right-[2%] bottom-[4%] z-40 flex items-center gap-3 rounded-sm border border-ember/30 bg-ink/80 px-4 py-3 whitespace-nowrap backdrop-blur">
                            <span className="size-2 animate-pulse rounded-full bg-ember" />
                            <span className="eyebrow text-bone/80">{content.badge}</span>
                        </div>
                    )}
                </div>

                {/* Mobile & tablet: stacked editorial grid */}
                <div className="mt-14 grid grid-cols-6 gap-3 lg:hidden">
                    <Reveal className="col-span-6 aspect-[4/3] overflow-hidden rounded-md border border-bone/10 sm:col-span-4 sm:row-span-2 sm:aspect-auto">
                        <Media name={introCollage.main.image} alt={introCollage.main.alt} sizes="(min-width: 640px) 66vw, 100vw" />
                    </Reveal>
                    <Reveal delay={0.1} className="col-span-3 aspect-square overflow-hidden rounded-md border border-bone/10 sm:col-span-2">
                        <Media name={introCollage.accent.image} alt={introCollage.accent.alt} sizes="(min-width: 640px) 33vw, 50vw" />
                    </Reveal>
                    <Reveal delay={0.15} className="col-span-3 aspect-square overflow-hidden rounded-md border border-bone/10 sm:col-span-2">
                        <Media name={introCollage.crew.image} alt={introCollage.crew.alt} sizes="(min-width: 640px) 33vw, 50vw" className="grayscale" />
                    </Reveal>
                    <Reveal delay={0.1} className="col-span-6 aspect-[16/9] overflow-hidden rounded-md border border-bone/10">
                        <Media name={introCollage.secondary.image} alt={introCollage.secondary.alt} sizes="100vw" className="grayscale contrast-125" />
                    </Reveal>
                </div>

                {pillars.length > 0 && (
                <div className="mx-auto mt-16 grid max-w-6xl gap-px overflow-hidden rounded-md border border-bone/10 bg-bone/10 sm:grid-cols-3 lg:mt-24">
                    {pillars.map((pillar, index) => (
                        <Reveal key={index} delay={(index % 3) * 0.1} className="flex flex-col gap-3 bg-ink p-6 sm:p-8">
                            <span className="eyebrow text-ember-ink">{String(index + 1).padStart(2, '0')}</span>
                            <h3 className="headline text-3xl text-bone">{pillar.label}</h3>
                            <p className="text-sm leading-relaxed whitespace-pre-line text-mist">{pillar.text}</p>
                        </Reveal>
                    ))}
                </div>
                )}
            </div>
        </section>
    );
}
