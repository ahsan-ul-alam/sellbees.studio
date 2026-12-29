import Footer from '@/Components/sections/Footer';
import Navigation from '@/Components/sections/Navigation';

/**
 * Shared chrome for every page: navigation, film grain overlay and footer.
 *
 * overflow-x: clip stops content that slides in from the side (Reveal) or
 * bleeds past the edge from making phones scroll sideways; unlike
 * overflow: hidden it keeps sticky elements and scroll effects working.
 */
export default function SiteLayout({ children }) {
    return (
        <div id="top" className="relative min-h-screen overflow-x-clip bg-ink text-bone">
            <a href="#main" className="eyebrow sr-only z-[80] rounded-sm bg-ember px-4 py-3 text-on-ember focus:not-sr-only focus:fixed focus:top-4 focus:left-4">
                Skip to content
            </a>
            <div className="film-grain" aria-hidden="true" />
            <Navigation />
            <main id="main">{children}</main>
            <Footer />
        </div>
    );
}
