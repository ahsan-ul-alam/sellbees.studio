import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import Media from '../ui/Media';
import SectionHeading from '../ui/SectionHeading';

function ExpertiseTile({ item, index, featured, featuredLabel }) {
    return (
        <motion.a
            href={item.link || '#contact'}
            initial={{ opacity: 0, scale: 0.94 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.8, delay: (index % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className={`group relative block overflow-hidden rounded-md border border-bone/10 bg-coal ${
                featured ? 'col-span-2 row-span-2 aspect-square sm:aspect-auto lg:col-start-2 lg:row-start-1' : 'aspect-[4/5] sm:aspect-square'
            }`}
            aria-label={item.title}
        >
            <Media
                name={item.image}
                alt={item.alt}
                sizes={featured ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw'}
                className="transition duration-[1.1s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent transition duration-500 group-hover:from-oxblood group-hover:via-oxblood/40" />
            <span className="eyebrow absolute top-4 left-4 text-bone/70">{String(index + 1).padStart(2, '0')}</span>
            <ArrowUpRight className="absolute top-4 right-4 size-5 text-bone/50 transition duration-500 group-hover:rotate-45 group-hover:text-ember-ink" />
            <div className="absolute right-0 bottom-0 left-0 p-4 sm:p-5">
                {featured && featuredLabel && <p className="eyebrow mb-3 text-ember-ink">{featuredLabel}</p>}
                <h3 className={`headline text-bone ${featured ? 'text-5xl sm:text-7xl' : 'text-2xl sm:text-3xl'}`}>{item.title}</h3>
            </div>
        </motion.a>
    );
}

export default function Expertise({ id, content }) {
    const expertise = content.items ?? [];
    const featuredItem = expertise.find((item) => item.featured);
    const otherItems = expertise.filter((item) => item !== featuredItem);

    return (
        <section id={id} aria-labelledby="expertise-title" className="relative overflow-hidden py-24 sm:py-32">

            <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8">
                <SectionHeading id="expertise-title" eyebrow={content.eyebrow} title={content.title} highlight={content.highlight}>
                    {content.intro}
                </SectionHeading>

                <div className="mx-auto mt-16 grid max-w-6xl grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    {featuredItem && <ExpertiseTile item={featuredItem} index={expertise.indexOf(featuredItem)} featured featuredLabel={content.featured_label} />}
                    {otherItems.map((item) => (
                        <ExpertiseTile key={expertise.indexOf(item)} item={item} index={expertise.indexOf(item)} />
                    ))}
                    {content.extra_enabled && (
                    <a
                        href={content.extra_link || '#contact'}
                        className="group flex aspect-[4/5] flex-col justify-between rounded-md border border-ember/40 bg-ember p-5 text-on-ember transition hover:bg-ember-soft sm:aspect-square"
                    >
                        <span className="eyebrow">{content.extra_label}</span>
                        <span className="flex items-end justify-between gap-3">
                            <span className="headline text-3xl leading-none sm:text-4xl">{content.extra_title}</span>
                            <ArrowUpRight className="size-7 shrink-0 transition duration-500 group-hover:rotate-45" />
                        </span>
                    </a>
                    )}
                </div>
            </div>
        </section>
    );
}
