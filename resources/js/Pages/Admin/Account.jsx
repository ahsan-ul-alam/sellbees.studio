import { Link, useForm } from '@inertiajs/react';
import { CircleAlert, KeyRound, LoaderCircle, Save } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import useUnsavedChangesWarning from '@/lib/useUnsavedChangesWarning';

const PASSWORD_HINT = 'At least 10 characters, with letters and numbers.';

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
 * The signed-in admin's details and password.
 */
export default function Account({ account, resetEmailsWork }) {
    const profile = useForm({ name: account.name, email: account.email, current_password: '' });
    const password = useForm({ current_password: '', password: '', password_confirmation: '' });

    const profileChanged = profile.data.name !== account.name || profile.data.email !== account.email;
    const emailChanged = profile.data.email.trim().toLowerCase() !== account.email.toLowerCase();
    const passwordTyped = Object.values(password.data).some((value) => value !== '');

    useUnsavedChangesWarning((profileChanged || passwordTyped) && !profile.processing && !password.processing);

    const saveProfile = (event) => {
        event.preventDefault();
        profile.put('/admin/account', {
            preserveScroll: true,
            onSuccess: () => profile.setData('current_password', ''),
        });
    };

    const savePassword = (event) => {
        event.preventDefault();
        password.put('/admin/account/password', {
            preserveScroll: true,
            onSuccess: () => password.reset(),
            onError: () => password.setData((current) => ({ ...current, password: '', password_confirmation: '' })),
        });
    };

    return (
        <AdminLayout title="Account" subtitle="Your name, sign-in email and password.">
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                    <form onSubmit={saveProfile} noValidate>
                        <Section title="Your details">
                            <div className="grid gap-5 sm:grid-cols-2">
                                <Field id="name" label="Name" error={profile.errors.name}>
                                    <input id="name" value={profile.data.name} onChange={(event) => profile.setData('name', event.target.value)} className="field" autoComplete="name" />
                                </Field>
                                <Field id="email" label="Sign-in email" help="Password reset links are sent here." error={profile.errors.email}>
                                    <input
                                        id="email"
                                        type="email"
                                        value={profile.data.email}
                                        onChange={(event) => profile.setData('email', event.target.value)}
                                        className="field"
                                        autoComplete="username"
                                    />
                                </Field>
                            </div>
                            {emailChanged && (
                                <Field id="profile_current_password" label="Current password" help="Needed to change your sign-in email." error={profile.errors.current_password}>
                                    <input
                                        id="profile_current_password"
                                        type="password"
                                        value={profile.data.current_password}
                                        onChange={(event) => profile.setData('current_password', event.target.value)}
                                        className="field"
                                        autoComplete="current-password"
                                    />
                                </Field>
                            )}
                            <div className="flex justify-end">
                                <button type="submit" disabled={profile.processing || !profileChanged} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
                                    {profile.processing ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                                    Save details
                                </button>
                            </div>
                        </Section>
                    </form>

                    <form onSubmit={savePassword} noValidate>
                        <Section title="Change password" description="Every other browser signed in to this account is signed out when you change it.">
                            <Field id="current_password" label="Current password" error={password.errors.current_password}>
                                <input
                                    id="current_password"
                                    type="password"
                                    value={password.data.current_password}
                                    onChange={(event) => password.setData('current_password', event.target.value)}
                                    className="field"
                                    autoComplete="current-password"
                                />
                            </Field>
                            <div className="grid gap-5 sm:grid-cols-2">
                                <Field id="password" label="New password" help={PASSWORD_HINT} error={password.errors.password}>
                                    <input
                                        id="password"
                                        type="password"
                                        value={password.data.password}
                                        onChange={(event) => password.setData('password', event.target.value)}
                                        className="field"
                                        autoComplete="new-password"
                                    />
                                </Field>
                                <Field id="password_confirmation" label="Repeat new password" error={password.errors.password_confirmation}>
                                    <input
                                        id="password_confirmation"
                                        type="password"
                                        value={password.data.password_confirmation}
                                        onChange={(event) => password.setData('password_confirmation', event.target.value)}
                                        className="field"
                                        autoComplete="new-password"
                                    />
                                </Field>
                            </div>
                            <div className="flex justify-end">
                                <button type="submit" disabled={password.processing || !passwordTyped} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
                                    {password.processing ? <LoaderCircle className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                                    Change password
                                </button>
                            </div>
                        </Section>
                    </form>
                </div>

                <aside className="flex flex-col gap-3 self-start rounded-xl border border-bone/10 bg-coal p-5 sm:p-6">
                    <h2 className="text-sm font-semibold text-bone">Forgot your password?</h2>
                    <p className="text-sm text-mist">Use "Forgot password?" on the sign-in page to get a reset link by email.</p>
                    {resetEmailsWork ? (
                        <p className="text-xs text-emerald-300">Email is set up, so reset links can be sent.</p>
                    ) : (
                        <p className="flex items-start gap-2 rounded-md bg-ember/[0.07] px-3 py-2 text-xs text-bone/85">
                            <CircleAlert className="mt-px size-3.5 shrink-0 text-ember" />
                            <span>
                                Reset links need an email account.{' '}
                                <Link href="/admin/email" className="underline decoration-ember underline-offset-4">
                                    Set up Email
                                </Link>{' '}
                                so you are never locked out.
                            </span>
                        </p>
                    )}
                </aside>
            </div>
        </AdminLayout>
    );
}
