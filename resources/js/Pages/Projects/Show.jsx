import { Head, Link, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import YouTubeEmbed from '@/Components/YouTubeEmbed';
import FinalCta from '@/Components/sections/FinalCta';
import { youtubeId } from '@/lib/youtube';
import Media from '@/Components/ui/Media';
import Reveal from '@/Components/ui/Reveal';
import SiteLayout from '@/Layouts/SiteLayout';

export default function Show({ project, nextProject, finalCta }) {
    const { studio } = usePage().props;
    const services = project.services ?? [];
    const gallery = project.gallery ?? [];

    const meta = [
        ['Client', project.client],
        ['Category', project.category],
        ['Year', project.year],
        ['Format', project.duration],
    ].filter(([, value]) => value);

    return (
        <SiteLayout>
            <Head>
                <title>{[project.title, project.category].filter(Boolean).join(' — ') + ` | ${studio.name}`}</title>
                <meta head-key="description" name="description" content={project.summary} />
            </Head>

            <article>
                <header className="relative flex min-h-[85vh] items-end overflow-hidden pt-32 pb-14 sm:pb-20">
                    <motion.div className="absolute inset-0" initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}>
                        <Media name={project.image} alt={`${project.title} — key frame`} priority sizes="100vw" />
                    </motion.div>
                    <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-ink/30" />

                    <div className="relative mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-5 sm:px-8">
                        <Link href="/#work" className="eyebrow inline-flex items-center gap-2 self-start text-bone/80 transition hover:text-ember-ink">
                            <ArrowLeft className="size-4" />
                            All work
                        </Link>
                        <motion.span
                            className="eyebrow self-start rounded-full bg-ember px-3 py-1 text-on-ember"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                        >
                            {project.category}
                        </motion.span>
                        <motion.h1
                            className="headline max-w-5xl text-[length:calc(clamp(3.25rem,11vw,10rem)*var(--heading-scale,1))] text-bone"
                            initial={{ opacity: 0, y: 40 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 1, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        >
                            {project.title}
                        </motion.h1>
                        <motion.p
                            className="max-w-2xl text-lg leading-relaxed text-bone/80"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.6 }}
                        >
                            {project.summary}
                        </motion.p>
                    </div>
                </header>

                <section className="mx-auto grid max-w-[1440px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12">
                    <Reveal as="dl" className="grid grid-cols-2 gap-px self-start overflow-hidden rounded-md border border-bone/10 bg-bone/10 lg:col-span-4">
                        {meta.map(([label, value]) => (
                            <div key={label} className="flex flex-col gap-1.5 bg-ink p-5">
                                <dt className="eyebrow text-[10px] text-mist">{label}</dt>
                                <dd className="text-sm text-bone">{value}</dd>
                            </div>
                        ))}
                        <div className="col-span-2 flex flex-col gap-3 bg-ink p-5">
                            <dt className="eyebrow text-[10px] text-mist">Services</dt>
                            <dd>
                                <ul className="flex flex-wrap gap-2">
                                    {services.map((service, index) => (
                                        <li key={index} className="eyebrow rounded-sm border border-bone/15 px-3 py-1.5 text-[10px] text-bone/80">
                                            {service}
                                        </li>
                                    ))}
                                </ul>
                            </dd>
                        </div>
                    </Reveal>

                    <Reveal delay={0.1} className="flex flex-col gap-6 lg:col-span-7 lg:col-start-6">
                        <p className="eyebrow text-ember-ink">The story</p>
                        <p className="text-xl leading-relaxed text-bone sm:text-2xl">{project.summary}</p>
                        <p className="text-base leading-relaxed whitespace-pre-line text-mist">{project.description}</p>
                        <a href="/#contact" className="btn-primary self-start">
                            Start a similar project
                            <ArrowUpRight className="size-4" />
                        </a>
                    </Reveal>
                </section>

                {youtubeId(project.video) && (
                    <section aria-label="The film" className="mx-auto max-w-[1440px] px-5 pb-16 sm:px-8">
                        <Reveal>
                            <YouTubeEmbed url={project.video} title={project.title} poster={project.image} />
                        </Reveal>
                    </section>
                )}

                <section aria-label="Production stills" className="mx-auto max-w-[1440px] px-5 pb-24 sm:px-8">
                    <div className="grid gap-4 md:grid-cols-2">
                        {gallery.map((image, index) => (
                            <Reveal
                                key={index}
                                delay={(index % 2) * 0.08}
                                className={`overflow-hidden rounded-md border border-bone/10 ${index === 0 && gallery.length % 2 === 1 ? 'aspect-[21/9] md:col-span-2' : 'aspect-[4/3]'}`}
                            >
                                <Media name={image} alt={`${project.title} — production still ${index + 1}`} sizes="(min-width: 768px) 50vw, 100vw" />
                            </Reveal>
                        ))}
                    </div>
                </section>

                {nextProject && nextProject.slug !== project.slug && (
                    <Link href={`/work/${nextProject.slug}`} className="group relative block overflow-hidden border-y border-bone/10">
                        <div className="absolute inset-0 opacity-30 transition duration-700 group-hover:opacity-50">
                            <Media name={nextProject.image} alt="" sizes="100vw" className="transition duration-[1.2s] group-hover:scale-105" />
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-oxblood/60" />
                        <div className="relative mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-5 py-16 sm:px-8 sm:py-24">
                            <div className="flex flex-col gap-3">
                                <span className="eyebrow text-ember-ink">Next project</span>
                                <span className="headline text-5xl text-bone sm:text-7xl">{nextProject.title}</span>
                                <span className="eyebrow text-mist">{nextProject.category}</span>
                            </div>
                            <span className="grid size-16 shrink-0 place-items-center rounded-full border border-bone/20 text-bone transition duration-500 group-hover:border-ember group-hover:bg-ember group-hover:text-on-ember sm:size-20">
                                <ArrowRight className="size-6" />
                            </span>
                        </div>
                    </Link>
                )}
            </article>

            {finalCta && <FinalCta content={finalCta} offPage />}
        </SiteLayout>
    );
}
