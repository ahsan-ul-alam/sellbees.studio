import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import Media from '@/Components/ui/Media';

const messages = {
    403: { title: 'Closed set', text: 'You do not have access to this page.' },
    404: { title: 'Scene not found', text: 'The page you are looking for was cut in the edit, or never existed.' },
    419: { title: 'Take expired', text: 'Your session expired. Refresh the page and try again.' },
    429: { title: 'Hold the roll', text: 'Too many requests in a short time. Please wait a moment and try again.' },
    500: { title: 'Technical difficulties', text: 'Something went wrong on our side. We are already on it.' },
    503: { title: 'Back in a moment', text: 'We are making a few changes behind the scenes. Please check back soon.' },
};

export default function Error({ status }) {
    const message = messages[status] ?? messages[500];

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-5 text-bone">
            <Head>
                <title>{`${status} — ${message.title}`}</title>
            </Head>
            <div className="absolute inset-0 opacity-20" aria-hidden="true">
                <Media name="reel-film-strip" alt="" sizes="100vw" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/80 to-oxblood/60" aria-hidden="true" />
            <div className="film-grain" aria-hidden="true" />

            <div className="relative flex max-w-2xl flex-col items-center gap-6 text-center">
                <p className="headline text-[length:calc(clamp(6rem,24vw,14rem)*var(--heading-scale,1))] leading-none text-ember-ink">{status}</p>
                <h1 className="headline text-5xl text-bone sm:text-6xl">{message.title}</h1>
                <p className="max-w-md text-mist">{message.text}</p>
                <Link href="/" className="btn-primary mt-4">
                    <ArrowLeft className="size-4" />
                    Back to home
                </Link>
            </div>
        </div>
    );
}
