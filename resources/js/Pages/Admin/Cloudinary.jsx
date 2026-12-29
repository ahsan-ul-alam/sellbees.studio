import { router, useForm, usePage } from '@inertiajs/react';
import { CircleAlert, CircleCheck, CloudOff, ExternalLink, KeyRound, LoaderCircle, PlugZap, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import useUnsavedChangesWarning from '@/lib/useUnsavedChangesWarning';

function Field({ id, label, help, error, children }) {
    return (
        <div className="flex flex-col gap-2">
            <label htmlFor={id} className="text-sm font-medium text-bone">
                {label}
            </label>
            {children}
            {error ? (
                <p id={`${id}-error`} className="flex items-start gap-1.5 text-xs text-red-300">
                    <CircleAlert className="mt-px size-3.5 shrink-0" />
                    {error}
                </p>
            ) : (
                help && <p className="text-xs leading-relaxed text-mist">{help}</p>
            )}
        </div>
    );
}

/**
 * Connect the studio's Cloudinary account, so images uploaded in the admin
 * panel are stored there and served resized as WebP/AVIF.
 */
export default function Cloudinary({ settings, status }) {
    const { errors: pageErrors } = usePage().props;
    const [testing, setTesting] = useState(false);
    const { data, setData, put, processing, errors, isDirty, setDefaults } = useForm({
        cloud_name: settings.cloudName,
        api_key: settings.apiKey,
        api_secret: '',
        folder: settings.folder,
    });

    useUnsavedChangesWarning(isDirty && !processing);

    const save = (event) => {
        event.preventDefault();
        const saved = { ...data, api_secret: '' };

        put('/admin/cloudinary', {
            preserveScroll: true,
            onSuccess: () => {
                setData(saved);
                setDefaults(saved);
            },
        });
    };

    const test = () => {
        setTesting(true);
        router.post('/admin/cloudinary/test', {}, { preserveScroll: true, onFinish: () => setTesting(false) });
    };

    const remove = () => {
        if (window.confirm('Remove the Cloudinary settings? Images already on Cloudinary keep working; new uploads will be stored on this website.')) {
            router.delete('/admin/cloudinary', { preserveScroll: true });
        }
    };

    const connectionError = pageErrors?.connection;

    return (
        <AdminLayout title="Cloudinary" subtitle="Connect your Cloudinary account to upload images from the admin panel.">
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                    <div
                        className={`flex items-start gap-4 rounded-xl border p-5 ${
                            status.canUpload ? 'border-emerald-400/30 bg-emerald-400/[0.06]' : 'border-bone/10 bg-coal'
                        }`}
                    >
                        <span
                            className={`grid size-10 shrink-0 place-items-center rounded-lg ${status.canUpload ? 'bg-emerald-400/15 text-emerald-300' : 'bg-bone/5 text-mist'}`}
                        >
                            {status.canUpload ? <CircleCheck className="size-5" /> : <CloudOff className="size-5" />}
                        </span>
                        <div className="flex flex-1 flex-col gap-1">
                            <p className="text-sm font-semibold text-bone">{status.canUpload ? 'Cloudinary is set up' : 'Not connected yet'}</p>
                            <p className="text-sm text-mist">
                                {status.canUpload
                                    ? `Uploads go to the "${settings.cloudName}" cloud${settings.folder ? `, in the ${settings.folder} folder` : ''}.${status.savedInAdmin ? '' : ' (Read from the .env file.)'}`
                                    : 'Until you connect it, images you upload are stored on this website instead.'}
                            </p>
                        </div>
                        {status.canUpload && (
                            <button
                                type="button"
                                onClick={test}
                                disabled={testing}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-bone/15 px-3 py-2 text-xs text-bone transition hover:border-bone/40 disabled:opacity-60"
                            >
                                {testing ? <LoaderCircle className="size-3.5 animate-spin" /> : <PlugZap className="size-3.5" />}
                                Test connection
                            </button>
                        )}
                    </div>

                    {connectionError && (
                        <p className="flex items-start gap-2 rounded-lg border border-red-400/30 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200" role="alert">
                            <CircleAlert className="mt-0.5 size-4 shrink-0" />
                            {connectionError}
                        </p>
                    )}

                    <form onSubmit={save} className="flex flex-col gap-5 rounded-xl border border-bone/10 bg-coal p-5 sm:p-6">
                        <div className="grid gap-5 sm:grid-cols-2">
                            <Field id="cloud_name" label="Cloud name" help="Shown at the top of your Cloudinary dashboard." error={errors.cloud_name}>
                                <input
                                    id="cloud_name"
                                    value={data.cloud_name}
                                    onChange={(event) => setData('cloud_name', event.target.value.trim())}
                                    className="field"
                                    autoComplete="off"
                                    spellCheck={false}
                                    placeholder="e.g. sellbees"
                                />
                            </Field>
                            <Field id="folder" label="Upload folder" help="Optional. Keeps the site's images together, e.g. sellbees-studio." error={errors.folder}>
                                <input
                                    id="folder"
                                    value={data.folder}
                                    onChange={(event) => setData('folder', event.target.value.trim())}
                                    className="field"
                                    autoComplete="off"
                                    spellCheck={false}
                                    placeholder="sellbees-studio"
                                />
                            </Field>
                            <Field id="api_key" label="API key" error={errors.api_key}>
                                <input
                                    id="api_key"
                                    value={data.api_key}
                                    onChange={(event) => setData('api_key', event.target.value.trim())}
                                    className="field"
                                    autoComplete="off"
                                    spellCheck={false}
                                    inputMode="numeric"
                                />
                            </Field>
                            <Field
                                id="api_secret"
                                label="API secret"
                                help={settings.hasSecret ? 'A secret is saved. Leave this empty to keep it.' : 'Stored encrypted. It never leaves the server.'}
                                error={errors.api_secret}
                            >
                                <div className="relative">
                                    <KeyRound className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-mist" />
                                    <input
                                        id="api_secret"
                                        type="password"
                                        value={data.api_secret}
                                        onChange={(event) => setData('api_secret', event.target.value.trim())}
                                        className="field pl-11"
                                        autoComplete="new-password"
                                        placeholder={settings.hasSecret ? '••••••••••••  saved' : ''}
                                    />
                                </div>
                            </Field>
                        </div>

                        <div className="flex flex-col-reverse gap-3 border-t border-bone/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                            {status.savedInAdmin ? (
                                <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-xs text-mist transition hover:text-red-300">
                                    <Trash2 className="size-3.5" />
                                    Remove settings
                                </button>
                            ) : (
                                <span />
                            )}
                            <button type="submit" disabled={processing || !isDirty} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
                                {processing ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                                Save and connect
                            </button>
                        </div>
                    </form>
                </div>

                <aside className="flex flex-col gap-4 self-start rounded-xl border border-bone/10 bg-coal p-5 sm:p-6">
                    <h2 className="text-sm font-semibold text-bone">Where to find these</h2>
                    <ol className="flex list-decimal flex-col gap-3 pl-4 text-sm text-mist marker:text-ember">
                        <li>Sign in to Cloudinary (a free account is enough).</li>
                        <li>
                            Your <span className="text-bone">cloud name</span> is at the top of the dashboard.
                        </li>
                        <li>
                            Open <span className="text-bone">Settings → API Keys</span> and copy the <span className="text-bone">API key</span> and{' '}
                            <span className="text-bone">API secret</span>.
                        </li>
                        <li>Paste them here and choose Save and connect. We check them straight away.</li>
                    </ol>
                    <a
                        href="https://console.cloudinary.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 self-start text-xs text-ember underline-offset-4 hover:underline"
                    >
                        Open Cloudinary <ExternalLink className="size-3.5" />
                    </a>
                    <p className="border-t border-bone/10 pt-4 text-xs leading-relaxed text-mist">
                        Then use the <span className="text-bone">Upload</span> button on any image in Sections or Site settings. Cloudinary images are resized and served as
                        WebP/AVIF automatically.
                    </p>
                </aside>
            </div>
        </AdminLayout>
    );
}
