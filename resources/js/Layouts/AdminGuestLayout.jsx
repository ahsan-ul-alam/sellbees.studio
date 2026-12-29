import { Head, usePage } from '@inertiajs/react';
import { CircleCheck } from 'lucide-react';

/**
 * The signed-out admin pages (sign in, forgot and reset password): the
 * studio name over a single card, with the server's success message on top.
 */
export default function AdminGuestLayout({ title, intro, children }) {
    const { props, flash } = usePage();
    const { studio } = props;
    const success = flash?.success;

    return (
        <div className="grid min-h-screen place-items-center bg-ink px-4 py-12 text-bone">
            <Head>
                <title>{`${title} · Admin · ${studio.name}`}</title>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="w-full max-w-sm">
                <div className="mb-8 flex flex-col items-center gap-3 text-center">
                    <span className="size-3 rounded-full bg-ember" aria-hidden="true" />
                    <h1 className="headline text-4xl text-bone">{studio.name}</h1>
                    <p className="eyebrow text-mist">Website admin</p>
                </div>

                {success && (
                    <p className="mb-5 flex items-start gap-2 rounded-lg border border-emerald-400/30 bg-emerald-400/[0.06] p-3 text-sm text-bone" role="status">
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-300" />
                        {success}
                    </p>
                )}

                <div className="flex flex-col gap-5 rounded-lg border border-bone/10 bg-coal p-6 sm:p-8">
                    {intro && (
                        <div className="flex flex-col gap-1.5">
                            <h2 className="text-base font-semibold text-bone">{title}</h2>
                            <p className="text-sm leading-relaxed text-mist">{intro}</p>
                        </div>
                    )}
                    {children}
                </div>
            </div>
        </div>
    );
}
