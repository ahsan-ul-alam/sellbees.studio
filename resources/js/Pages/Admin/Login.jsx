import { Link, useForm } from '@inertiajs/react';
import { CircleAlert, LoaderCircle, LogIn } from 'lucide-react';
import AdminGuestLayout from '@/Layouts/AdminGuestLayout';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({ email: '', password: '', remember: false });

    const submit = (event) => {
        event.preventDefault();
        post('/admin/login', { onFinish: () => setData('password', '') });
    };

    return (
        <AdminGuestLayout title="Sign in">
            <form onSubmit={submit} noValidate className="flex flex-col gap-5">
                {errors.email && (
                    <p id="email-error" className="flex items-start gap-2 rounded-sm border border-ember/50 bg-oxblood/60 p-3 text-sm text-bone" role="alert">
                        <CircleAlert className="mt-0.5 size-4 shrink-0 text-ember-ink" />
                        {errors.email}
                    </p>
                )}

                <div className="flex flex-col gap-2">
                    <label htmlFor="email" className="eyebrow text-bone/80">
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        autoComplete="username"
                        autoFocus
                        required
                        value={data.email}
                        onChange={(event) => setData('email', event.target.value)}
                        aria-invalid={errors.email ? true : undefined}
                        aria-describedby={errors.email ? 'email-error' : undefined}
                        className="field"
                    />
                </div>

                <div className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-3">
                        <label htmlFor="password" className="eyebrow text-bone/80">
                            Password
                        </label>
                        <Link href="/admin/forgot-password" className="text-xs text-mist underline decoration-ember/60 underline-offset-4 transition hover:text-bone">
                            Forgot password?
                        </Link>
                    </div>
                    <input
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={data.password}
                        onChange={(event) => setData('password', event.target.value)}
                        aria-invalid={errors.password ? true : undefined}
                        className="field"
                    />
                    {errors.password && <p className="text-xs text-ember-ink">{errors.password}</p>}
                </div>

                <label className="flex items-center gap-3 text-sm text-mist">
                    <input
                        type="checkbox"
                        checked={data.remember}
                        onChange={(event) => setData('remember', event.target.checked)}
                        className="size-4 accent-[var(--color-ember)]"
                    />
                    Keep me signed in
                </label>

                <button type="submit" disabled={processing} className="btn-primary w-full disabled:cursor-wait disabled:opacity-70">
                    {processing ? <LoaderCircle className="size-4 animate-spin" /> : <LogIn className="size-4" />}
                    Sign in
                </button>
            </form>
        </AdminGuestLayout>
    );
}
