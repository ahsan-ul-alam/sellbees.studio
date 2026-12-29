import { Link, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import Logo from '../Logo';
import { pageLink } from '@/lib/links';

/**
 * Sticky navigation: a slightly see-through bar in the theme's secondary colour
 * (whitish by default) with links in black or white to match, that turn the
 * primary colour on hover, and a soft shadow once the page scrolls. Collapses
 * into a full-screen menu on mobile.
 */
export default function Navigation() {
    const { url, props } = usePage();
    const isHome = url === '/' || url.startsWith('/#') || url.startsWith('/?');
    const [scrolled, setScrolled] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    const { studio, theme } = props;
    const navLinks = studio.navigation ?? [];
    const resolveHref = (href) => (isHome ? href : pageLink(href));
    const ctaHref = resolveHref(studio.ctaLink || '#contact');

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 24);
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });

        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        document.body.style.overflow = menuOpen ? 'hidden' : '';

        const handleKeyDown = (event) => event.key === 'Escape' && setMenuOpen(false);
        document.addEventListener('keydown', handleKeyDown);

        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [menuOpen]);

    return (
        <header
            className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
                scrolled ? 'border-on-secondary/10 bg-secondary/90 shadow-[0_10px_30px_-18px_rgba(0,0,0,0.6)] backdrop-blur-md' : 'border-on-secondary/5 bg-secondary/95 backdrop-blur-sm'
            }`}
        >
            <nav aria-label="Main" className="mx-auto flex h-18 max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8">
                <Link href="/" className="shrink-0" aria-label={`${studio.name} — home`}>
                    <Logo surface={theme?.headerSurface ?? 'light'} imageClassName="h-11 sm:h-12" />
                </Link>

                <ul className="hidden items-center gap-1 lg:flex">
                    {navLinks.map((link) => (
                        <li key={link.href + link.label}>
                            <a href={resolveHref(link.href)} className="eyebrow rounded-sm px-4 py-2 font-semibold text-on-secondary transition hover:bg-ember hover:text-on-ember">
                                {link.label}
                            </a>
                        </li>
                    ))}
                </ul>

                <div className="flex items-center gap-3">
                    {studio.ctaLabel && (
                        <a href={ctaHref} className="btn-primary hidden px-5 py-3 sm:inline-flex">
                            {studio.ctaLabel}
                            <ArrowUpRight className="size-4" />
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={() => setMenuOpen(true)}
                        className="grid size-11 place-items-center rounded-sm border border-on-secondary/15 text-on-secondary lg:hidden"
                        aria-label="Open menu"
                        aria-expanded={menuOpen}
                        aria-controls="mobile-menu"
                    >
                        <Menu className="size-5" />
                    </button>
                </div>
            </nav>

            <AnimatePresence>
                {menuOpen && (
                    <motion.div
                        id="mobile-menu"
                        className="fixed inset-0 z-50 flex flex-col bg-ink lg:hidden"
                        initial={{ clipPath: 'inset(0 0 100% 0)' }}
                        animate={{ clipPath: 'inset(0 0 0% 0)' }}
                        exit={{ clipPath: 'inset(0 0 100% 0)' }}
                        transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
                    >
                        <div className="flex h-20 items-center justify-between px-5 sm:px-8">
                            <Logo surface={theme?.pageSurface ?? 'dark'} />
                            <button
                                type="button"
                                onClick={() => setMenuOpen(false)}
                                className="grid size-11 place-items-center rounded-sm border border-bone/15 text-bone"
                                aria-label="Close menu"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <ul className="flex flex-1 flex-col justify-center gap-2 px-5 sm:px-8">
                            {navLinks.map((link, index) => (
                                <motion.li
                                    key={link.href + link.label}
                                    initial={{ opacity: 0, y: 30 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.25 + index * 0.06, duration: 0.5 }}
                                >
                                    <a
                                        href={resolveHref(link.href)}
                                        onClick={() => setMenuOpen(false)}
                                        className="group flex items-baseline gap-4 border-b border-bone/10 py-3"
                                    >
                                        <span className="eyebrow text-ember-ink">{String(index + 1).padStart(2, '0')}</span>
                                        <span className="headline text-5xl text-bone transition group-hover:text-ember-ink sm:text-6xl">{link.label}</span>
                                    </a>
                                </motion.li>
                            ))}
                        </ul>

                        <div className="flex flex-col gap-4 px-5 pb-8 sm:px-8">
                            {studio.ctaLabel && (
                                <a href={ctaHref} onClick={() => setMenuOpen(false)} className="btn-primary w-full">
                                    {studio.ctaLabel}
                                    <ArrowUpRight className="size-4" />
                                </a>
                            )}
                            {studio.contact.email && <p className="eyebrow text-center text-mist">{studio.contact.email}</p>}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
}
