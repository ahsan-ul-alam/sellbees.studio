import { Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, CircleAlert, CornerDownRight, ExternalLink, Info, LoaderCircle, Plus, Save, Trash2, X } from 'lucide-react';
import { FieldControl } from '@/Components/admin/fields';
import AdminLayout from '@/Layouts/AdminLayout';
import useUnsavedChangesWarning from '@/lib/useUnsavedChangesWarning';

const IMAGE_HELP = 'Upload or drop an image, or paste an ImgBB direct link (i.ibb.co/…), a Cloudinary link, or cloudinary:folder/photo.';

/**
 * Turns a title into a URL slug: "The Long Road" -> "the-long-road".
 */
function slugify(text) {
    return String(text ?? '')
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80);
}

/**
 * Create or edit one project. A new project's slug follows its title until the slug is edited by hand.
 */
export default function Form({ project, fields, content, sectionEnabled }) {
    const isNew = project === null;
    const { data, setData, post, put, processing, errors, isDirty, setDefaults } = useForm({ content });
    const errorCount = Object.keys(errors).length;

    useUnsavedChangesWarning(isDirty && !processing);

    const updateField = (name, next) =>
        setData((current) => {
            const updated = { ...current.content, [name]: next };
            const slugFollowsTitle = isNew && (current.content.slug ?? '') === slugify(current.content.title);

            if (name === 'title' && slugFollowsTitle) {
                updated.slug = slugify(next);
            }

            return { ...current, content: updated };
        });

    const submit = (event) => {
        event.preventDefault();

        const options = {
            preserveScroll: (page) => Object.keys(page.props.errors ?? {}).length === 0,
            onSuccess: () => setDefaults(),
        };

        if (isNew) {
            post('/admin/projects', options);
        } else {
            put(`/admin/projects/${project.id}`, options);
        }
    };

    const destroy = () => {
        if (window.confirm(`Delete "${project.title}"? Its page /work/${project.slug} will stop working. This cannot be undone.`)) {
            router.delete(`/admin/projects/${project.id}`);
        }
    };

    const canView = !isNew && project.isPublished && sectionEnabled;
    const newSlug = String(data.content.slug ?? '').trim().toLowerCase();
    const slugChanging = !isNew && newSlug !== '' && newSlug !== project.slug;

    const removeRedirect = (redirect) => {
        if (window.confirm(`Stop redirecting /work/${redirect.slug}? Links to it will show "not found".`)) {
            router.delete(`/admin/projects/${project.id}/redirects/${redirect.id}`, { preserveScroll: true });
        }
    };

    const actions = (
        <>
            <Link href="/admin/projects" className="btn-ghost px-4 py-2.5">
                <ArrowLeft className="size-4" />
                All projects
            </Link>
            {canView && (
                <a href={`/work/${project.slug}`} target="_blank" rel="noopener" className="btn-ghost px-4 py-2.5">
                    View on site
                    <ExternalLink className="size-4" />
                </a>
            )}
        </>
    );

    return (
        <AdminLayout
            title={isNew ? 'New project' : project.title}
            subtitle={isNew ? 'It is added to the end of the list. Reorder it from the Projects page.' : `/work/${project.slug}`}
            actions={actions}
        >
            {!sectionEnabled && (
                <p className="mb-6 flex items-start gap-3 rounded-md border border-bone/15 bg-coal p-4 text-sm text-bone/80">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-mist" />
                    <span>
                        The Featured productions section is switched off, so projects are not shown on the website. Turn it on from{' '}
                        <Link href="/admin/sections" className="text-bone underline decoration-ember underline-offset-4">
                            Sections
                        </Link>
                        .
                    </span>
                </p>
            )}

            <form onSubmit={submit} noValidate>
                {errorCount > 0 && (
                    <div className="mb-6 flex items-start gap-3 rounded-md border border-ember/50 bg-oxblood/60 p-4 text-sm text-bone" role="alert">
                        <CircleAlert className="mt-0.5 size-4 shrink-0 text-ember-ink" />
                        {errorCount === 1 ? 'One field needs attention' : `${errorCount} fields need attention`} — they are highlighted below.
                    </div>
                )}

                <div className="grid gap-6 rounded-lg border border-bone/10 bg-coal p-5 sm:grid-cols-2 sm:p-8">
                    {Object.entries(fields).map(([name, field]) => (
                        <FieldControl
                            key={name}
                            field={field.type === 'image' && !field.help ? { ...field, help: IMAGE_HELP } : field}
                            path={[name]}
                            value={data.content[name]}
                            errors={errors}
                            onChange={(next) => updateField(name, next)}
                        />
                    ))}
                </div>

                {slugChanging && (
                    <p className="mt-6 flex items-start gap-3 rounded-lg border border-ember/40 bg-ember/[0.07] p-4 text-sm text-bone/90" role="status">
                        <Info className="mt-0.5 size-4 shrink-0 text-ember" />
                        <span>
                            The page address is changing from <strong className="text-bone">/work/{project.slug}</strong> to{' '}
                            <strong className="text-bone">/work/{newSlug}</strong>. Old links keep working: they will redirect permanently to the new address.
                        </span>
                    </p>
                )}

                {!isNew && project.redirects.length > 0 && (
                    <section className="mt-6 flex flex-col gap-3 rounded-lg border border-bone/10 bg-coal p-5 sm:p-6">
                        <header className="flex flex-col gap-1">
                            <h2 className="text-sm font-semibold text-bone">Old addresses</h2>
                            <p className="text-xs text-mist">These earlier addresses redirect visitors and search engines to /work/{project.slug}.</p>
                        </header>
                        <ul className="flex flex-col gap-2">
                            {project.redirects.map((redirect) => (
                                <li key={redirect.id} className="flex items-center gap-3 rounded-md border border-bone/10 bg-ink px-3 py-2 text-sm">
                                    <CornerDownRight className="size-4 shrink-0 text-mist" />
                                    <span className="min-w-0 flex-1 truncate text-bone/90">/work/{redirect.slug}</span>
                                    <button
                                        type="button"
                                        onClick={() => removeRedirect(redirect)}
                                        className="grid size-8 shrink-0 place-items-center rounded-md text-mist transition hover:bg-bone/5 hover:text-red-300"
                                        aria-label={`Stop redirecting /work/${redirect.slug}`}
                                        title="Stop redirecting"
                                    >
                                        <X className="size-4" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <div className="sticky bottom-0 z-30 -mx-4 mt-6 flex flex-col-reverse gap-3 border-t border-bone/10 bg-ink/95 px-4 py-4 backdrop-blur sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:rounded-lg sm:border sm:px-5">
                    {isNew ? (
                        <span />
                    ) : (
                        <button type="button" onClick={destroy} className="eyebrow inline-flex items-center gap-2 text-mist transition hover:text-red-300">
                            <Trash2 className="size-4" />
                            Delete project
                        </button>
                    )}
                    <div className="flex items-center gap-4">
                        <span className="eyebrow text-[10px] text-mist" aria-live="polite">
                            {isNew ? 'Not saved yet' : isDirty ? 'Unsaved changes' : 'All changes saved'}
                        </span>
                        <button type="submit" disabled={processing} className="btn-primary disabled:cursor-wait disabled:opacity-70">
                            {processing ? <LoaderCircle className="size-4 animate-spin" /> : isNew ? <Plus className="size-4" /> : <Save className="size-4" />}
                            {isNew ? 'Create project' : 'Save changes'}
                        </button>
                    </div>
                </div>
            </form>
        </AdminLayout>
    );
}
