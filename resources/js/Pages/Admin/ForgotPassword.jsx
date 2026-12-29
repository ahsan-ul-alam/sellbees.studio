import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CircleAlert, LoaderCircle, Send } from 'lucide-react';
import AdminGuestLayout from '@/Layouts/AdminGuestLayout';

export default function ForgotPassword() {
    const { data, setData, post, processing, errors, wasSuccessful } = useForm({ email: '' });

    const submit = (event) => {
        event.preventDefault();
        post('/admin/forgot-password', { preserveScroll: true });
    };

    return (
        <AdminGuestLayout title="Forgot your password?" intro="Enter the email you sign in with and we will email you a link to choose a new password.">
            <form onSubmit={submit} noValidate className="flex flex-col gap-5">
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
                    {errors.email && (
                        <p id="email-error" className="flex items-start gap-1.5 text-xs text-ember-ink" role="alert">
                            <CircleAlert className="mt-px size-3.5 shrink-0" />
                            {errors.email}
                        </p>
                    )}
                </div>

                <button type="submit" disabled={processing} className="btn-primary w-full disabled:cursor-wait disabled:opacity-70">
                    {processing ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
                    {wasSuccessful ? 'Send again' : 'Email me a reset link'}
                </button>

                <p className="border-t border-bone/10 pt-4 text-xs leading-relaxed text-mist">
                    The email is sent from the account set up in Admin → Email. If email has never been set up, ask your developer to run{' '}
                    <code className="text-bone/80">php artisan studio:create-admin</code> with your email to set a new password.
                </p>

                <Link href="/admin/login" className="inline-flex items-center gap-1.5 self-center text-sm text-mist transition hover:text-bone">
                    <ArrowLeft className="size-4" />
                    Back to sign in
                </Link>
            </form>
        </AdminGuestLayout>
    );
}
