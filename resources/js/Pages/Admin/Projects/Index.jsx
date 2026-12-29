import { Link, router, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowUp, CircleAlert, Clapperboard, ExternalLink, Eye, EyeOff, ImageOff, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatDate } from '@/lib/dates';
import { resolveImage } from '@/lib/media';

function Thumbnail({ image }) {
    const { media } = usePage().props;
    const resolved = resolveImage(image, media);
    const [failed, setFailed] = useState(false);

    if (!resolved || failed) {
        return (
            <span className="grid aspect-video w-full place-items-center rounded-md bg-ink text-mist sm:w-40">
                <ImageOff className="size-5" />
            </span>
        );
    }

    return <img src={resolved.small} alt="" onError={() => setFailed(true)} className="aspect-video w-full rounded-md bg-ink object-cover sm:w-40" />;
}

/**
 * Every project, in website order: thumbnails, show/hide, reorder, edit, delete.
 */
export default function Index({ projects: initialProjects, sectionEnabled }) {
    const [projects, setProjects] = useState(initialProjects);
    const [saving, setSaving] = useState(false);

    useEffect(() => setProjects(initialProjects), [initialProjects]);

    const move = (index, offset) => {
        const target = index + offset;

        if (target < 0 || target >= projects.length) {
            return;
        }

        const previous = projects;
        const next = [...projects];
        [next[index], next[target]] = [next[target], next[index]];
        setProjects(next);
        setSaving(true);

        router.patch(
            '/admin/projects/order',
            { order: next.map((project) => project.id) },
            {
                preserveScroll: true,
                preserveState: true,
                onError: () => setProjects(previous),
                onFinish: () => setSaving(false),
            },
        );
    };

    const toggleVisibility = (project) => router.patch(`/admin/projects/${project.id}/visibility`, {}, { preserveScroll: true });

    const destroy = (project) => {
        if (window.confirm(`Delete "${project.title}"? Its page /work/${project.slug} will stop working. This cannot be undone.`)) {
            router.delete(`/admin/projects/${project.id}`, { preserveScroll: true });
        }
    };

    const shownCount = projects.filter((project) => project.isPublished).length;

    return (
        <AdminLayout
            title="Projects"
            subtitle={`${shownCount} of ${projects.length} shown on the website, in this order.`}
            actions={
                <>
                    <Link href="/admin/sections/featured_productions" className="btn-ghost px-4 py-2.5">
                        Section headings
                    </Link>
                    <Link href="/admin/projects/create" className="btn-primary px-4 py-2.5">
                        <Plus className="size-4" />
                        Add project
                    </Link>
                </>
            }
        >
            {!sectionEnabled && (
                <p className="mb-6 flex items-start gap-3 rounded-lg border border-bone/15 bg-coal p-4 text-sm text-bone/80">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-mist" />
                    <span>
                        The Featured productions section is switched off, so no projects show on the website and their pages return "not found". Turn it on from{' '}
                        <Link href="/admin/sections" className="text-bone underline decoration-ember underline-offset-4">
                            Sections
                        </Link>
                        .
                    </span>
                </p>
            )}

            {projects.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-bone/15 px-6 py-16 text-center">
                    <Clapperboard className="size-8 text-mist" />
                    <p className="text-base text-bone">No projects yet</p>
                    <p className="max-w-sm text-sm text-mist">Add your first production with its key image, film and case study.</p>
                    <Link href="/admin/projects/create" className="btn-primary mt-2 px-4 py-2.5">
                        <Plus className="size-4" />
                        Add project
                    </Link>
                </div>
            ) : (
                <ol className="flex flex-col gap-3">
                    {projects.map((project, index) => (
                        <li
                            key={project.id}
                            className={`flex flex-col gap-4 rounded-xl border p-3 sm:flex-row sm:items-center sm:p-4 ${
                                project.isPublished ? 'border-bone/10 bg-coal' : 'border-dashed border-bone/15 bg-ink'
                            }`}
                        >
                            <Link href={`/admin/projects/${project.id}/edit`} className={`relative shrink-0 ${project.isPublished ? '' : 'opacity-50'}`}>
                                <Thumbnail image={project.image} />
                                {project.hasVideo && (
                                    <span className="absolute bottom-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-ember text-on-ember" title="Has a film">
                                        <Play className="size-3 fill-current" />
                                    </span>
                                )}
                            </Link>

                            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="eyebrow text-[10px] text-ember">{String(index + 1).padStart(2, '0')}</span>
                                    <Link href={`/admin/projects/${project.id}/edit`} className="truncate text-base font-semibold text-bone hover:text-ember">
                                        {project.title}
                                    </Link>
                                    {project.isPublished ? (
                                        <span className="eyebrow inline-flex items-center gap-1 rounded-full bg-ember/15 px-2 py-0.5 text-[9px] text-ember">
                                            <Eye className="size-3" /> Shown
                                        </span>
                                    ) : (
                                        <span className="eyebrow inline-flex items-center gap-1 rounded-full bg-bone/5 px-2 py-0.5 text-[9px] text-mist">
                                            <EyeOff className="size-3" /> Hidden
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-mist">{[project.category, project.year].filter(Boolean).join(' · ') || 'No category yet'}</p>
                                <p className="text-xs text-mist/80">
                                    /work/{project.slug}
                                    {project.updatedAt && <> · edited {formatDate(project.updatedAt)}</>}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => move(index, -1)}
                                    disabled={index === 0 || saving}
                                    className="grid size-9 place-items-center rounded-md border border-bone/10 text-bone/80 transition hover:border-bone/30 disabled:opacity-30"
                                    aria-label={`Move ${project.title} up`}
                                >
                                    <ArrowUp className="size-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => move(index, 1)}
                                    disabled={index === projects.length - 1 || saving}
                                    className="grid size-9 place-items-center rounded-md border border-bone/10 text-bone/80 transition hover:border-bone/30 disabled:opacity-30"
                                    aria-label={`Move ${project.title} down`}
                                >
                                    <ArrowDown className="size-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => toggleVisibility(project)}
                                    className="grid size-9 place-items-center rounded-md border border-bone/10 text-bone/80 transition hover:border-bone/30"
                                    aria-label={project.isPublished ? `Hide ${project.title}` : `Show ${project.title}`}
                                    title={project.isPublished ? 'Hide from website' : 'Show on website'}
                                >
                                    {project.isPublished ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                </button>
                                {project.isPublished && sectionEnabled && (
                                    <a
                                        href={`/work/${project.slug}`}
                                        target="_blank"
                                        rel="noopener"
                                        className="grid size-9 place-items-center rounded-md border border-bone/10 text-bone/80 transition hover:border-bone/30"
                                        aria-label={`View ${project.title} on the website`}
                                        title="View page"
                                    >
                                        <ExternalLink className="size-4" />
                                    </a>
                                )}
                                <button
                                    type="button"
                                    onClick={() => destroy(project)}
                                    className="grid size-9 place-items-center rounded-md border border-bone/10 text-bone/80 transition hover:border-red-400/60 hover:text-red-300"
                                    aria-label={`Delete ${project.title}`}
                                    title="Delete"
                                >
                                    <Trash2 className="size-4" />
                                </button>
                                <Link href={`/admin/projects/${project.id}/edit`} className="btn-ghost px-4 py-2">
                                    <Pencil className="size-3.5" />
                                    Edit
                                </Link>
                            </div>
                        </li>
                    ))}
                </ol>
            )}
        </AdminLayout>
    );
}
