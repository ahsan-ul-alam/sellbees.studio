import { router, useForm, usePage } from '@inertiajs/react';
import { BellRing, CircleAlert, CircleCheck, KeyRound, LoaderCircle, MailCheck, MailX, Save, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import Toggle from '@/Components/admin/Toggle';
import AdminLayout from '@/Layouts/AdminLayout';
import useUnsavedChangesWarning from '@/lib/useUnsavedChangesWarning';

/**
 * Common providers' SMTP servers, to fill the form in one click.
 */
const PRESETS = [
    { name: 'Gmail', host: 'smtp.gmail.com', port: 587, encryption: 'tls', note: 'Use a Google "app password", not your normal password (Google Account → Security → App passwords).' },
    { name: 'Outlook / Microsoft 365', host: 'smtp.office365.com', port: 587, encryption: 'tls', note: 'Your administrator may need to allow "authenticated SMTP" for the mailbox.' },
    { name: 'Zoho Mail', host: 'smtp.zoho.com', port: 465, encryption: 'ssl', note: null },
    { name: 'Hostinger', host: 'smtp.hostinger.com', port: 465, encryption: 'ssl', note: null },
    { name: 'Brevo', host: 'smtp-relay.brevo.com', port: 587, encryption: 'tls', note: 'Use the SMTP login and key from Brevo → SMTP & API.' },
];

const ENCRYPTIONS = [
    { value: 'tls', label: 'TLS (STARTTLS) — usually port 587' },
    { value: 'ssl', label: 'SSL — usually port 465' },
    { value: 'none', label: 'None — not recommended' },
];

function Field({ id, label, help, error, children, className = '' }) {
    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            <label htmlFor={id} className="text-sm font-medium text-bone">
                {label}
            </label>
            {children}
            {error ? (
                <p className="flex items-start gap-1.5 text-xs text-red-300">
                    <CircleAlert className="mt-px size-3.5 shrink-0" />
                    {error}
                </p>
            ) : (
                help && <p className="text-xs leading-relaxed text-mist">{help}</p>
            )}
        </div>
    );
}

function Section({ title, description, children }) {
    return (
        <section className="flex flex-col gap-5 rounded-xl border border-bone/10 bg-coal p-5 sm:p-6">
            <header className="flex flex-col gap-1">
                <h2 className="text-sm font-semibold text-bone">{title}</h2>
                {description && <p className="text-xs text-mist">{description}</p>}
            </header>
            {children}
        </section>
    );
}

/**
 * Outgoing email: the SMTP account and who gets emailed about new inquiries.
 */
export default function Email({ settings, status }) {
    const { errors: pageErrors } = usePage().props;
    const [sending, setSending] = useState(false);
    const [presetNote, setPresetNote] = useState(null);
    const { data, setData, put, processing, errors, isDirty, setDefaults } = useForm({
        notify: settings.notify,
        recipients: settings.recipients,
        host: settings.host,
        port: settings.port,
        encryption: settings.encryption,
        username: settings.username,
        password: '',
        from_address: settings.fromAddress,
        from_name: settings.fromName,
        confirm_visitors: settings.confirmVisitors,
        confirmation_message: settings.confirmationMessage,
    });

    useUnsavedChangesWarning(isDirty && !processing);

    const recipientError = errors.recipients ?? Object.entries(errors).find(([key]) => key.startsWith('recipients.'))?.[1];

    const applyPreset = (preset) => {
        setData((current) => ({ ...current, host: preset.host, port: preset.port, encryption: preset.encryption }));
        setPresetNote(preset.note ? `${preset.name}: ${preset.note}` : null);
    };

    const save = (event) => {
        event.preventDefault();
        const saved = { ...data, password: '' };

        put('/admin/email', {
            preserveScroll: true,
            onSuccess: () => {
                setData(saved);
                setDefaults(saved);
            },
        });
    };

    const sendTest = () => {
        setSending(true);
        router.post('/admin/email/test', {}, { preserveScroll: true, onFinish: () => setSending(false) });
    };

    const remove = () => {
        if (window.confirm('Remove the email settings? New inquiries will only appear in the dashboard.')) {
            router.delete('/admin/email', { preserveScroll: true });
        }
    };

    return (
        <AdminLayout title="Email" subtitle="Get an email the moment a new project inquiry arrives.">
            <form onSubmit={save} className="grid gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                    <div
                        className={`flex items-start gap-4 rounded-xl border p-5 ${status.notifies ? 'border-emerald-400/30 bg-emerald-400/[0.06]' : 'border-bone/10 bg-coal'}`}
                    >
                        <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${status.notifies ? 'bg-emerald-400/15 text-emerald-300' : 'bg-bone/5 text-mist'}`}>
                            {status.notifies ? <CircleCheck className="size-5" /> : <MailX className="size-5" />}
                        </span>
                        <div className="flex flex-1 flex-col gap-1">
                            <p className="text-sm font-semibold text-bone">{status.notifies ? 'Inquiry emails are on' : 'Inquiry emails are off'}</p>
                            <p className="text-sm text-mist">
                                {status.notifies
                                    ? `New inquiries are emailed to ${settings.recipients}. They also stay in the dashboard.`
                                    : 'New inquiries only appear in the dashboard until an SMTP account is saved and emails are switched on.'}
                            </p>
                        </div>
                        {status.hasSmtp && (
                            <button
                                type="button"
                                onClick={sendTest}
                                disabled={sending || isDirty}
                                title={isDirty ? 'Save your changes first' : undefined}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-bone/15 px-3 py-2 text-xs text-bone transition hover:border-bone/40 disabled:opacity-50"
                            >
                                {sending ? <LoaderCircle className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                                Send test email
                            </button>
                        )}
                    </div>

                    {pageErrors?.connection && (
                        <p className="flex items-start gap-2 rounded-lg border border-red-400/30 bg-red-400/[0.06] px-4 py-3 text-sm break-words text-red-200" role="alert">
                            <CircleAlert className="mt-0.5 size-4 shrink-0" />
                            {pageErrors.connection}
                        </p>
                    )}

                    <Section title="Inquiry notifications">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <BellRing className="mt-0.5 size-4 shrink-0 text-ember" />
                                <div className="flex flex-col gap-1">
                                    <span className="text-sm text-bone">Email me new inquiries</span>
                                    <span className="text-xs text-mist">Each email has the full details. Reply to it to answer the client directly.</span>
                                </div>
                            </div>
                            <Toggle checked={data.notify} onChange={(value) => setData('notify', value)} label="Email me new inquiries" />
                        </div>
                        <Field id="recipients" label="Send to" help="One or more addresses, separated by commas (up to 5)." error={recipientError}>
                            <input
                                id="recipients"
                                value={data.recipients}
                                onChange={(event) => setData('recipients', event.target.value)}
                                className="field"
                                placeholder="you@studio.com, producer@studio.com"
                                autoComplete="off"
                            />
                        </Field>
                    </Section>

                    <Section title="Visitor confirmation" description="An automatic reply to the person who sent the inquiry, from your sender email.">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <MailCheck className="mt-0.5 size-4 shrink-0 text-ember" />
                                <div className="flex flex-col gap-1">
                                    <span className="text-sm text-bone">Email visitors a confirmation</span>
                                    <span className="text-xs text-mist">
                                        It thanks them, repeats the service, budget and timeline they picked, and their replies come to you. Works even when
                                        inquiry emails to you are off.
                                    </span>
                                </div>
                            </div>
                            <Toggle checked={data.confirm_visitors} onChange={(value) => setData('confirm_visitors', value)} label="Email visitors a confirmation" />
                        </div>
                        {data.confirm_visitors && !status.hasSmtp && (
                            <p className="flex items-start gap-2 rounded-md bg-ember/[0.07] px-3 py-2 text-xs text-bone/85">
                                <CircleAlert className="mt-px size-3.5 shrink-0 text-ember" />
                                Confirmations start once the SMTP account below is saved.
                            </p>
                        )}
                        <Field
                            id="confirmation_message"
                            label="Message"
                            help="Optional, up to 1,000 characters. Leave empty to use the thank-you message from the contact form. Separate paragraphs with a blank line."
                            error={errors.confirmation_message}
                        >
                            <textarea
                                id="confirmation_message"
                                rows={4}
                                maxLength={1000}
                                value={data.confirmation_message}
                                onChange={(event) => setData('confirmation_message', event.target.value)}
                                className="field min-h-28 resize-y"
                                placeholder={settings.defaultConfirmationMessage}
                            />
                        </Field>
                    </Section>

                    <Section title="SMTP account" description="The mailbox the website sends email from.">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-mist">Quick fill:</span>
                            {PRESETS.map((preset) => (
                                <button
                                    key={preset.name}
                                    type="button"
                                    onClick={() => applyPreset(preset)}
                                    className={`rounded-full border px-3 py-1 text-xs transition ${
                                        data.host === preset.host ? 'border-ember bg-ember/10 text-ember' : 'border-bone/15 text-mist hover:border-bone/40 hover:text-bone'
                                    }`}
                                >
                                    {preset.name}
                                </button>
                            ))}
                        </div>
                        {presetNote && <p className="rounded-md bg-ember/[0.07] px-3 py-2 text-xs text-bone/85">{presetNote}</p>}

                        <div className="grid gap-5 sm:grid-cols-6">
                            <Field id="host" label="SMTP server" error={errors.host} className="sm:col-span-4">
                                <input
                                    id="host"
                                    value={data.host}
                                    onChange={(event) => setData('host', event.target.value.trim())}
                                    className="field"
                                    placeholder="smtp.gmail.com"
                                    autoComplete="off"
                                    spellCheck={false}
                                />
                            </Field>
                            <Field id="port" label="Port" error={errors.port} className="sm:col-span-2">
                                <input
                                    id="port"
                                    type="number"
                                    min={1}
                                    max={65535}
                                    value={data.port}
                                    onChange={(event) => setData('port', event.target.value)}
                                    className="field"
                                />
                            </Field>
                            <Field id="encryption" label="Encryption" error={errors.encryption} className="sm:col-span-6">
                                <select id="encryption" value={data.encryption} onChange={(event) => setData('encryption', event.target.value)} className="field">
                                    {ENCRYPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field id="username" label="Username" help="Usually your full email address." error={errors.username} className="sm:col-span-3">
                                <input
                                    id="username"
                                    value={data.username}
                                    onChange={(event) => setData('username', event.target.value.trim())}
                                    className="field"
                                    autoComplete="off"
                                    spellCheck={false}
                                />
                            </Field>
                            <Field
                                id="password"
                                label="Password"
                                help={settings.hasPassword ? 'A password is saved. Leave this empty to keep it.' : 'Stored encrypted. It never leaves the server.'}
                                error={errors.password}
                                className="sm:col-span-3"
                            >
                                <div className="relative">
                                    <KeyRound className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-mist" />
                                    <input
                                        id="password"
                                        type="password"
                                        value={data.password}
                                        onChange={(event) => setData('password', event.target.value)}
                                        className="field pl-11"
                                        autoComplete="new-password"
                                        placeholder={settings.hasPassword ? '••••••••••••  saved' : ''}
                                    />
                                </div>
                            </Field>
                            <Field id="from_address" label="Sender email" help="Must be an address the SMTP account may send from." error={errors.from_address} className="sm:col-span-3">
                                <input
                                    id="from_address"
                                    type="email"
                                    value={data.from_address}
                                    onChange={(event) => setData('from_address', event.target.value.trim())}
                                    className="field"
                                    placeholder="hello@yourstudio.com"
                                    autoComplete="off"
                                />
                            </Field>
                            <Field id="from_name" label="Sender name" help="Optional. Defaults to the studio name." error={errors.from_name} className="sm:col-span-3">
                                <input
                                    id="from_name"
                                    value={data.from_name}
                                    onChange={(event) => setData('from_name', event.target.value)}
                                    className="field"
                                    placeholder="Sellbees Studio"
                                    autoComplete="off"
                                />
                            </Field>
                        </div>
                    </Section>

                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                        {status.isSaved ? (
                            <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-xs text-mist transition hover:text-red-300">
                                <Trash2 className="size-3.5" />
                                Remove email settings
                            </button>
                        ) : (
                            <span />
                        )}
                        <button type="submit" disabled={processing || !isDirty} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
                            {processing ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                            Save settings
                        </button>
                    </div>
                </div>

                <aside className="flex flex-col gap-4 self-start rounded-xl border border-bone/10 bg-coal p-5 sm:p-6">
                    <h2 className="text-sm font-semibold text-bone">How it works</h2>
                    <ol className="flex list-decimal flex-col gap-3 pl-4 text-sm text-mist marker:text-ember">
                        <li>Pick your email provider under Quick fill, or type its SMTP server.</li>
                        <li>Enter the mailbox's username and password. For Gmail, create an app password first.</li>
                        <li>Switch on "Email me new inquiries", add who should receive them, and save.</li>
                        <li>Choose Send test email to check everything works.</li>
                    </ol>
                    <p className="border-t border-bone/10 pt-4 text-xs leading-relaxed text-mist">
                        Inquiries are always saved in the dashboard first. If an email ever fails to send, nothing is lost — the inquiry is still in your inbox here.
                    </p>
                </aside>
            </form>
        </AdminLayout>
    );
}
