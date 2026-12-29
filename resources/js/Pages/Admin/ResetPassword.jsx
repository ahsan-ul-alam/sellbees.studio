import { Link, useForm } from '@inertiajs/react';
import { CircleAlert, KeyRound, LoaderCircle } from 'lucide-react';
import AdminGuestLayout from '@/Layouts/AdminGuestLayout';

const PASSWORD_HINT = 'At least 10 characters, with letters and numbers.';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors } = useForm({ token, email, password: '', password_confirmation: '' });

    const submit = (event) => {
        event.preventDefault();
        post('/admin/reset-password', { onFinish: () => setData((current) => ({ ...current, password: '', password_confirmation: '' })) });
    };

    return (
        <AdminGuestLayout title="Choose a new password" intro="After saving you will be signed out everywhere and can sign in with the new password.">
            <form onSubmit={submit} noValidate className="flex flex-col gap-5">
                {errors.email && (
                    <div className="flex flex-col gap-2 rounded-sm border border-ember/50 bg-oxblood/60 p-3 text-sm text-bone" role="alert">
                        <p className="flex items-start gap-2">
                            <CircleAlert className="mt-0.5 size-4 shrink-0 text-ember-ink" />
                            {errors.email}
                        </p>
                        <Link href="/admin/forgot-password" className="self-start pl-6 text-xs underline decoration-ember underline-offset-4">
                            Send a new link
                        </Link>
                    </div>
                )}

                <div className="flex flex-col gap-2">
                    <label htmlFor="email" className="eyebrow text-bone/80">
                        Email
                    </label>
                    <input id="email" type="email" autoComplete="username" value={data.email} onChange={(event) => setData('email', event.target.value)} className="field" />
                </div>

                <div className="flex flex-col gap-2">
                    <label htmlFor="password" className="eyebrow text-bone/80">
                        New password
                    </label>
                    <input
                        id="password"
                        type="password"
                        autoComplete="new-password"
                        autoFocus
                        value={data.password}
                        onChange={(event) => setData('password', event.target.value)}
                        aria-invalid={errors.password ? true : undefined}
                        aria-describedby="password-help"
                        className="field"
                    />
                    <p id="password-help" className={`text-xs ${errors.password ? 'text-ember-ink' : 'text-mist'}`}>
                        {errors.password ?? PASSWORD_HINT}
                    </p>
                </div>

                <div className="flex flex-col gap-2">
                    <label htmlFor="password_confirmation" className="eyebrow text-bone/80">
                        Repeat new password
                    </label>
                    <input
                        id="password_confirmation"
                        type="password"
                        autoComplete="new-password"
                        value={data.password_confirmation}
                        onChange={(event) => setData('password_confirmation', event.target.value)}
                        className="field"
                    />
                </div>

                <button type="submit" disabled={processing} className="btn-primary w-full disabled:cursor-wait disabled:opacity-70">
                    {processing ? <LoaderCircle className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                    Save new password
                </button>
            </form>
        </AdminGuestLayout>
    );
}
