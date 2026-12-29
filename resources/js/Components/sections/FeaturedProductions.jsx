import { Link } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Play } from 'lucide-react';
import { useState } from 'react';
import ProjectModal from '../ProjectModal';
import HandNote from '../ui/HandNote';
import Media from '../ui/Media';
import SectionHeading from '../ui/SectionHeading';
import { youtubeId } from '@/lib/youtube';

function ProjectCard({ project, index, featured, onOpen }) {
    return (
        <motion.article
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.9, delay: (index % 3) * 0.12, ease: [0.22, 1, 0.36, 1] }}
            className={`group relative flex flex-col overflow-hidden rounded-md border transition duration-500 ${
                featured
                    ? 'z-10 border-ember/50 bg-oxblood shadow-[0_30px_100px_-20px_rgba(0,0,0,0.7)] lg:-my-8'
                    : 'border-bone/10 bg-coal hover:border-bone/25'
            }`}
        >
            <button
                type="button"
                onClick={() => onOpen(project)}
                className="relative block aspect-[4/3] overflow-hidden text-left lg:aspect-[4/5]"
                aria-label={`Open project details: ${project.title}`}
            >
                <Media
                    name={project.image}
                    alt={`${project.title} — ${project.category}`}
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    className={`transition duration-[1.2s] group-hover:scale-105 ${featured ? '' : 'grayscale-[35%] group-hover:grayscale-0'}`}
                />
                <div className={`absolute inset-0 ${featured ? 'bg-gradient-to-t from-oxblood via-oxblood/30 to-ember/10 mix-blend-normal' : 'bg-gradient-to-t from-coal via-coal/10 to-transparent'}`} />
                <span className="eyebrow absolute top-4 left-4 rounded-full border border-bone/20 bg-ink/60 px-3 py-1 text-bone backdrop-blur">
                    {project.category}
                </span>
                <span
                    className={`absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-ember text-on-ember transition duration-500 ${
                        youtubeId(project.video) ? 'shadow-[0_0_30px_4px_var(--glow-ember)]' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                    }`}
                >
                    <Play className="ml-0.5 size-4 fill-current" />
                </span>
            </button>

            <div className="flex flex-1 flex-col gap-4 p-6">
                <div className="flex items-baseline justify-between gap-4">
                    <h3 className="headline text-4xl text-bone">{project.title}</h3>
                    <span className="eyebrow text-mist">{project.year}</span>
                </div>
                {project.summary && <p className="text-sm leading-relaxed text-mist">{project.summary}</p>}
                <ul className="flex flex-wrap gap-2">
                    {(project.services ?? []).slice(0, 3).map((service, serviceIndex) => (
                        <li key={serviceIndex} className={`eyebrow rounded-sm px-2.5 py-1 text-[10px] ${featured ? 'bg-ember/20 text-bone' : 'bg-bone/5 text-bone/70'}`}>
                            {service}
                        </li>
                    ))}
                </ul>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-bone/10 pt-4">
                    <button type="button" onClick={() => onOpen(project)} className="eyebrow text-bone transition hover:text-ember-ink">
                        Quick look
                    </button>
                    <Link href={`/work/${project.slug}`} className="eyebrow inline-flex items-center gap-2 text-bone transition hover:text-ember-ink">
                        Case study
                        <ArrowUpRight className="size-4 text-ember-ink" />
                    </Link>
                </div>
            </div>
        </motion.article>
    );
}

export default function FeaturedProductions({ id, content }) {
    const projects = content.projects ?? [];
    const [activeProject, setActiveProject] = useState(null);

    const startSimilarProject = () => {
        setActiveProject(null);
        setTimeout(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }), 350);
    };

    return (
        <section id={id} aria-labelledby="work-title" className="relative overflow-hidden py-24 sm:py-32">
            <p className="ghost-text absolute top-16 left-1/2 -translate-x-1/2 text-[28vw] whitespace-nowrap lg:text-[20rem]" aria-hidden="true">
                {content.ghost_word}
            </p>

            <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8">
                <SectionHeading id="work-title" eyebrow={content.eyebrow} title={content.title} highlight={content.highlight}>
                    {content.intro}
                </SectionHeading>

                <div className="relative mx-auto mt-20 grid max-w-6xl gap-6 lg:grid-cols-3 lg:items-center lg:gap-5">
                    {projects.map((project, index) => (
                        <ProjectCard key={project.slug} project={project} index={index} featured={index % 3 === 1} onOpen={setActiveProject} />
                    ))}
                </div>

                {content.hand_note && (
                    <div className="mx-auto mt-14 flex max-w-6xl justify-center lg:justify-end">
                        <HandNote arrow="up-right" className="lg:mr-24">
                            {content.hand_note}
                        </HandNote>
                    </div>
                )}
            </div>

            <ProjectModal project={activeProject} onClose={() => setActiveProject(null)} onStartProject={startSimilarProject} />
        </section>
    );
}
