import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import Media from './ui/Media';
import Modal from './ui/Modal';
import YouTubeEmbed from './YouTubeEmbed';
import { youtubeId } from '@/lib/youtube';

/**
 * Quick-look modal for a featured production, linking through to its page.
 */
export default function ProjectModal({ project, onClose, onStartProject }) {
    return (
        <Modal open={project !== null} onClose={onClose} label={project?.title ?? 'Project details'} className="max-w-5xl">
            {project && (
                <div className="overflow-hidden rounded-md border border-bone/10 bg-coal">
                    {youtubeId(project.video) ? (
                        <div className="flex flex-col gap-3 p-3 sm:p-4">
                            <YouTubeEmbed url={project.video} title={project.title} poster={project.image} />
                            <div className="flex flex-wrap items-center gap-3 px-2 pt-2 sm:px-4">
                                <span className="eyebrow rounded-full bg-ember px-3 py-1 text-on-ember">{project.category}</span>
                                <h2 className="headline text-4xl text-bone sm:text-5xl">{project.title}</h2>
                            </div>
                        </div>
                    ) : (
                    <div className="relative aspect-[16/9] overflow-hidden">
                        <Media name={project.image} alt={`${project.title} — key frame`} sizes="(min-width: 1024px) 1024px, 100vw" />
                        <div className="absolute inset-0 bg-gradient-to-t from-coal via-coal/20 to-transparent" />
                        <div className="absolute bottom-0 left-0 flex flex-col gap-3 p-5 sm:p-8">
                            <span className="eyebrow self-start rounded-full bg-ember px-3 py-1 text-on-ember">{project.category}</span>
                            <h2 className="headline text-4xl text-bone sm:text-6xl">{project.title}</h2>
                        </div>
                    </div>
                    )}

                    <div className="grid gap-8 p-5 sm:p-8 md:grid-cols-5">
                        <div className="flex flex-col gap-5 md:col-span-3">
                            <p className="text-lg leading-relaxed text-bone">{project.summary}</p>
                            <p className="text-sm leading-relaxed whitespace-pre-line text-mist">{project.description}</p>
                            <div className="grid grid-cols-2 gap-3">
                                {(project.gallery ?? []).slice(0, 2).map((image, imageIndex) => (
                                    <div key={imageIndex} className="aspect-[4/3] overflow-hidden rounded-sm border border-bone/10">
                                        <Media name={image} alt={`${project.title} — production still`} sizes="(min-width: 768px) 300px, 50vw" />
                                    </div>
                                ))}
                            </div>
                        </div>

                        <aside className="flex flex-col gap-6 md:col-span-2">
                            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-bone/10 bg-bone/10">
                                {[
                                    ['Client', project.client],
                                    ['Year', project.year],
                                    ['Format', project.duration],
                                    ['Category', project.category],
                                ]
                                    .filter(([, value]) => value)
                                    .map(([label, value]) => (
                                    <div key={label} className="flex flex-col gap-1 bg-coal p-4">
                                        <dt className="eyebrow text-[10px] text-mist">{label}</dt>
                                        <dd className="text-sm text-bone">{value}</dd>
                                    </div>
                                ))}
                            </dl>
                            <div>
                                <p className="eyebrow text-mist">Services</p>
                                <ul className="mt-3 flex flex-wrap gap-2">
                                    {(project.services ?? []).map((service, serviceIndex) => (
                                        <li key={serviceIndex} className="eyebrow rounded-sm border border-bone/15 px-3 py-1.5 text-[10px] text-bone/80">
                                            {service}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="mt-auto flex flex-col gap-3">
                                <Link href={`/work/${project.slug}`} className="btn-primary">
                                    View full case study
                                    <ArrowUpRight className="size-4" />
                                </Link>
                                <button type="button" onClick={onStartProject} className="btn-ghost">
                                    Start a similar project
                                </button>
                            </div>
                        </aside>
                    </div>
                </div>
            )}
        </Modal>
    );
}
