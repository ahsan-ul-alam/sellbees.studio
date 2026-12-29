import { Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, ExternalLink, LoaderCircle, Mail, MailQuestion, Phone, Save, Trash2 } from 'lucide-react';
import StatusBadge from '@/Components/admin/StatusBadge';
import AdminLayout from '@/Layouts/AdminLayout';
import useUnsavedChangesWarning from '@/lib/useUnsavedChangesWarning';
import { formatDateTime } from '@/lib/dates';

function Detail({ label, children }) {
    return (
        <div className="flex flex-col gap-1">
            <dt className="eyebrow text-[10px] text-mist">{label}</dt>
            <dd className="text-sm break-words text-bone">{children || <span className="text-mist">—</span>}</dd>
        </div>
    );
}

/**
 * One project inquiry in full, with its status and the team's private notes.
 */
export default function Show({ inquiry, statuses }) {
    const { data, setData, put, processing, errors, isDirty, setDefaults } = useForm({ status: inquiry.status, notes: inquiry.notes });

    useUnsavedChangesWarning(isDirty && !processing);

    const save = (event) => {
        event.preventDefault();
        put(`/admin/inquiries/${inquiry.id}`, { preserveScroll: true, onSuccess: () => setDefaults() });
    };

    const destroy = () => {
        if (window.confirm(`Delete the inquiry from ${inquiry.fullName}? This cannot be undone.`)) {
            router.delete(`/admin/inquiries/${inquiry.id}`);
        }
    };

    const replySubject = encodeURIComponent(`Re: your ${inquiry.service} inquiry`);

    return (
        <AdminLayout
            title={inquiry.fullName}
            actions={
                <>
                    <Link href="/admin/inquiries" className="btn-ghost px-4 py-2.5">
                        <ArrowLeft className="size-4" />
                        All inquiries
                    </Link>
                    <a href={`mailto:${inquiry.email}?subject=${replySubject}`} className="btn-primary px-4 py-2.5">
                        <Mail className="size-4" />
                        Reply by email
                    </a>
                </>
            }
        >
            <div className="grid gap-6 lg:grid-cols-12">
                <section className="flex flex-col gap-6 rounded-lg border border-bone/10 bg-coal p-5 sm:p-7 lg:col-span-8" aria-labelledby="inquiry-message">
                    <div className="flex flex-wrap items-center gap-3">
                        <StatusBadge status={inquiry.status} statuses={statuses} />
                        <time dateTime={inquiry.receivedAt} className="eyebrow text-[10px] text-mist">
                            Received {formatDateTime(inquiry.receivedAt)}
                        </time>
                    </div>

                    <div className="flex flex-col gap-3">
                        <h2 id="inquiry-message" className="eyebrow text-ember-ink">
                            Project description
                        </h2>
                        <p className="text-base leading-relaxed whitespace-pre-line text-bone/90">{inquiry.description}</p>
                    </div>

                    <dl className="grid gap-5 border-t border-bone/10 pt-6 sm:grid-cols-3">
                        <Detail label="Service">{inquiry.service}</Detail>
                        <Detail label="Budget">{inquiry.budget}</Detail>
                        <Detail label="Timeline">{inquiry.timeline}</Detail>
                    </dl>

                    {inquiry.referenceUrl && (
                        <a
                            href={inquiry.referenceUrl}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="inline-flex items-center gap-2 self-start text-sm break-all text-ember-ink underline-offset-4 hover:underline"
                        >
                            <ExternalLink className="size-4 shrink-0" />
                            {inquiry.referenceUrl}
                        </a>
                    )}
                </section>

                <div className="flex flex-col gap-6 lg:col-span-4">
                    <section className="flex flex-col gap-5 rounded-lg border border-bone/10 bg-coal p-5 sm:p-6" aria-labelledby="inquiry-contact">
                        <h2 id="inquiry-contact" className="eyebrow text-ember-ink">
                            Contact
                        </h2>
                        <dl className="flex flex-col gap-4">
                            <Detail label="Email">
                                <a href={`mailto:${inquiry.email}`} className="hover:text-ember-ink">
                                    {inquiry.email}
                                </a>
                            </Detail>
                            <Detail label="Phone">
                                {inquiry.phone && (
                                    <a href={`tel:${inquiry.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-2 hover:text-ember-ink">
                                        <Phone className="size-3.5" />
                                        {inquiry.phone}
                                    </a>
                                )}
                            </Detail>
                            <Detail label="Company">{inquiry.company}</Detail>
                        </dl>
                    </section>

                    <form onSubmit={save} className="flex flex-col gap-4 rounded-lg border border-bone/10 bg-coal p-5 sm:p-6" aria-labelledby="inquiry-followup">
                        <h2 id="inquiry-followup" className="eyebrow text-ember-ink">
                            Follow-up
                        </h2>

                        <label className="flex flex-col gap-2">
                            <span className="text-sm text-bone">Status</span>
                            <select value={data.status} onChange={(event) => setData('status', event.target.value)} className="field">
                                {statuses.map((status) => (
                                    <option key={status.value} value={status.value}>
                                        {status.label}
                                    </option>
                                ))}
                            </select>
                            {errors.status && <span className="text-sm text-red-400">{errors.status}</span>}
                        </label>

                        <label className="flex flex-col gap-2">
                            <span className="text-sm text-bone">Private notes</span>
                            <textarea
                                value={data.notes}
                                onChange={(event) => setData('notes', event.target.value)}
                                rows={5}
                                maxLength={5000}
                                placeholder="Only your team sees these notes."
                                className="field resize-y"
                            />
                            {errors.notes && <span className="text-sm text-red-400">{errors.notes}</span>}
                        </label>

                        <button type="submit" disabled={processing || !isDirty} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
                            {processing ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                            Save
                        </button>
                    </form>

                    <div className="flex flex-wrap gap-2">
                        <Link href={`/admin/inquiries/${inquiry.id}/unread`} method="post" as="button" className="btn-ghost flex-1 px-4 py-2.5">
                            <MailQuestion className="size-4" />
                            Mark unread
                        </Link>
                        <button type="button" onClick={destroy} className="btn-ghost flex-1 px-4 py-2.5 hover:border-red-400/60 hover:text-red-300">
                            <Trash2 className="size-4" />
                            Delete
                        </button>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
