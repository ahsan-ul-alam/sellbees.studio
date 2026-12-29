import { Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, CircleAlert, ExternalLink, LoaderCircle, RotateCcw, Save } from 'lucide-react';
import { Fragment } from 'react';
import { FieldControl } from '@/Components/admin/fields';
import AdminLayout from '@/Layouts/AdminLayout';
import useUnsavedChangesWarning from '@/lib/useUnsavedChangesWarning';

const IMAGE_HELP = 'Upload or drop an image, or paste an ImgBB direct link (i.ibb.co/…), a Cloudinary link, or cloudinary:folder/photo. Built-in image names also work.';

export default function Edit({ section, fields, content }) {
    const { data, setData, put, processing, errors, isDirty, setDefaults, clearErrors } = useForm({ content });
    const errorCount = Object.keys(errors).length;
    const previewHref = section.anchor ? `/#${section.anchor}` : '/';

    useUnsavedChangesWarning(isDirty);

    const submit = (event) => {
        event.preventDefault();

        put(`/admin/sections/${section.key}`, {
            preserveScroll: (page) => Object.keys(page.props.errors ?? {}).length === 0,
            onSuccess: () => setDefaults(),
        });
    };

    const resetToDefaults = () => {
        if (!window.confirm(`Restore "${section.label}" to its original content? Your edits to this section will be lost.`)) {
            return;
        }

        router.delete(`/admin/sections/${section.key}/content`, {
            preserveScroll: true,
            onSuccess: (page) => {
                clearErrors();
                setData('content', page.props.content);
                setDefaults('content', page.props.content);
            },
        });
    };

    const actions = (
        <>
            <Link href="/admin/sections" className="btn-ghost px-4 py-2.5">
                <ArrowLeft className="size-4" />
                All sections
            </Link>
            <a href={previewHref} target="_blank" rel="noopener" className="btn-ghost px-4 py-2.5">
                View on site
                <ExternalLink className="size-4" />
            </a>
        </>
    );

    return (
        <AdminLayout title={section.label} actions={actions}>
            <p className="-mt-4 mb-6 max-w-3xl text-sm text-mist">{section.description}</p>

            {!section.enabled && (
                <p className="mb-6 flex items-start gap-3 rounded-md border border-bone/15 bg-coal p-4 text-sm text-bone/80">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-mist" />
                    <span>
                        This section is switched off, so visitors do not see it. Turn it on from{' '}
                        <Link href="/admin/sections" className="text-bone underline decoration-ember underline-offset-4">
                            the section list
                        </Link>
                        .
                    </span>
                </p>
            )}

            {section.manage && (
                <Link
                    href={section.manage.href}
                    className="group mb-6 flex items-center gap-4 rounded-xl border border-ember/40 bg-ember/[0.07] px-5 py-4 transition hover:border-ember"
                >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-sm font-semibold text-bone">{section.manage.label}</span>
                        <span className="text-xs text-mist">{section.manage.text}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-ember transition group-hover:translate-x-1" />
                </Link>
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
                        <Fragment key={name}>
                            {field.group && (
                                <h2 className="eyebrow mt-4 border-t border-bone/10 pt-8 text-ember-ink sm:col-span-2">{field.group}</h2>
                            )}
                            <FieldControl
                                field={field.type === 'image' && !field.help ? { ...field, help: IMAGE_HELP } : field}
                                path={[name]}
                                value={data.content[name]}
                                errors={errors}
                                onChange={(next) => setData((current) => ({ ...current, content: { ...current.content, [name]: next } }))}
                            />
                        </Fragment>
                    ))}
                </div>

                <div className="sticky bottom-0 z-30 -mx-4 mt-6 flex flex-col-reverse gap-3 border-t border-bone/10 bg-ink/95 px-4 py-4 backdrop-blur sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:rounded-lg sm:border sm:px-5">
                    <button type="button" onClick={resetToDefaults} className="eyebrow inline-flex items-center gap-2 text-mist transition hover:text-ember-ink">
                        <RotateCcw className="size-4" />
                        Reset to defaults
                    </button>
                    <div className="flex items-center gap-4">
                        <span className="eyebrow text-[10px] text-mist" aria-live="polite">
                            {isDirty ? 'Unsaved changes' : 'All changes saved'}
                        </span>
                        <button type="submit" disabled={processing} className="btn-primary disabled:cursor-wait disabled:opacity-70">
                            {processing ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                            Save changes
                        </button>
                    </div>
                </div>
            </form>
        </AdminLayout>
    );
}
