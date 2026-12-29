import { Link, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Logo from '../Logo';
import { pageLink } from '@/lib/links';

const DRAWER_EASE = [0.32, 0.72, 0, 1];

/**
 * The mobile and tablet menu: a panel that slides in from the left over a
 * dimmed page. Rendered into <body> through a portal, because the header's
 * backdrop blur would otherwise trap a fixed-position panel inside the bar.
 */
function MenuDrawer({ open, onClose, links, resolveHref, studio, theme, ctaHref, returnFocusRef }) {
    const closeButtonRef = useRef(null);

    useEffect(() => {
        if (!open) {
            return undefined;
        }

        const { body } = document;
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        const previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
        body.style.overflow = 'hidden';
        body.style.paddingRight = scrollbarWidth > 0 ? `${scrollbarWidth}px` : previous.paddingRight;
        closeButtonRef.current?.focus();

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        document.addEventListener('keydown', handleKeyDown);

        // Close if the window grows to the desktop layout while open.
        const desktop = window.matchMedia('(min-width: 1280px)');
        const handleDesktop = (event) => event.matches && onClose();
        desktop.addEventListener('change', handleDesktop);

        const returnFocusTo = returnFocusRef.current;

        return () => {
            body.style.overflow = previous.overflow;
            body.style.paddingRight = previous.paddingRight;
            document.removeEventListener('keydown', handleKeyDown);
            desktop.removeEventListener('change', handleDesktop);
            returnFocusTo?.focus({ preventScroll: true });
        };
    }, [open, onClose, returnFocusRef]);

    if (typeof document === 'undefined') {
        return null;
    }

    return createPortal(
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[70] xl:hidden">
                    <motion.div
                        className="absolute inset-0 bg-ink/70 backdrop-blur-[2px]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        onClick={onClose}
                        aria-hidden="true"
                    />

                    <motion.div
                        id="mobile-menu"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Menu"
                        className="absolute inset-y-0 left-0 flex w-[min(86vw,380px)] flex-col overflow-y-auto border-r border-bone/10 bg-ink shadow-[24px_0_60px_-20px_rgba(0,0,0,0.7)]"
                        initial={{ x: '-100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '-100%' }}
                        transition={{ duration: 0.45, ease: DRAWER_EASE }}
                    >
                        <div className="flex h-18 shrink-0 items-center justify-between gap-4 border-b border-bone/10 px-5">
                            <Link href="/" onClick={onClose} aria-label={`${studio.name} — home`}>
                                <Logo surface={theme?.pageSurface ?? 'dark'} imageClassName="h-10" />
                            </Link>
                            <button
                                ref={closeButtonRef}
                                type="button"
                                onClick={onClose}
                                className="grid size-11 shrink-0 place-items-center rounded-sm border border-bone/15 text-bone transition hover:border-ember hover:text-ember-ink"
                                aria-label="Close menu"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <nav aria-label="Mobile" className="flex-1 px-5 py-6">
                            <ul className="flex flex-col">
                                {links.map((link, index) => (
                                    <motion.li
                                        key={link.href + link.label}
                                        initial={{ opacity: 0, x: -16 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.12 + index * 0.04, duration: 0.35, ease: DRAWER_EASE }}
                                    >
                                        <a
                                            href={resolveHref(link.href)}
                                            onClick={onClose}
                                            className="group flex items-baseline gap-4 border-b border-bone/10 py-4"
                                        >
                                            <span className="eyebrow w-6 shrink-0 text-ember-ink">{String(index + 1).padStart(2, '0')}</span>
                                            <span className="headline min-w-0 text-[length:calc(2rem*var(--heading-scale,1))] break-words text-bone transition group-hover:text-ember-ink">
                                                {link.label}
                                            </span>
                                        </a>
                                    </motion.li>
                                ))}
                            </ul>
                        </nav>

                        <div className="flex shrink-0 flex-col gap-4 border-t border-bone/10 px-5 py-6">
                            {studio.ctaLabel && (
                                <a href={ctaHref} onClick={onClose} className="btn-primary w-full">
                                    {studio.ctaLabel}
                                    <ArrowUpRight className="size-4" />
                                </a>
                            )}
                            {studio.contact.email && (
                                <a href={`mailto:${studio.contact.email}`} className="eyebrow text-center break-all text-mist transition hover:text-ember-ink">
                                    {studio.contact.email}
                                </a>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body,
    );
}

/**
 * Sticky navigation: a slightly see-through bar in the theme's secondary colour
 * (whitish by default) with links in black or white to match, that turn the
 * primary colour on hover, and a soft shadow once the page scrolls. Below
 * 1280px the links move into a drawer that slides in from the left.
 */
export default function Navigation() {
    const { url, props } = usePage();
    const isHome = url === '/' || url.startsWith('/#') || url.startsWith('/?');
    const [scrolled, setScrolled] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuButtonRef = useRef(null);
    const closeMenu = useRef(() => setMenuOpen(false)).current;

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

    // Close the drawer when navigating to another page.
    useEffect(() => {
        setMenuOpen(false);
    }, [url]);

    return (
        <header
            className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
                scrolled ? 'border-on-secondary/10 bg-secondary/90 shadow-[0_10px_30px_-18px_rgba(0,0,0,0.6)] backdrop-blur-sm' : 'border-on-secondary/5 bg-secondary/95 backdrop-blur-sm'
            }`}
        >
            <nav aria-label="Main" className="mx-auto flex h-18 max-w-[1440px] items-center justify-between gap-4 px-4 sm:gap-6 sm:px-8">
                <Link href="/" className="min-w-0 shrink" aria-label={`${studio.name} — home`}>
                    <Logo surface={theme?.headerSurface ?? 'light'} imageClassName="h-10 sm:h-12" />
                </Link>

                <ul className="hidden items-center gap-1 xl:flex">
                    {navLinks.map((link) => (
                        <li key={link.href + link.label}>
                            <a href={resolveHref(link.href)} className="eyebrow rounded-sm px-4 py-2 font-semibold whitespace-nowrap text-on-secondary transition hover:bg-ember hover:text-on-ember">
                                {link.label}
                            </a>
                        </li>
                    ))}
                </ul>

                <div className="flex shrink-0 items-center gap-3">
                    {studio.ctaLabel && (
                        <a href={ctaHref} className="btn-primary hidden shrink-0 px-5 py-3 whitespace-nowrap sm:inline-flex">
                            {studio.ctaLabel}
                            <ArrowUpRight className="size-4" />
                        </a>
                    )}
                    <button
                        ref={menuButtonRef}
                        type="button"
                        onClick={() => setMenuOpen(true)}
                        className="relative z-10 grid size-11 shrink-0 place-items-center rounded-sm border border-on-secondary/15 bg-secondary text-on-secondary transition hover:border-ember xl:hidden"
                        aria-label="Open menu"
                        aria-expanded={menuOpen}
                        aria-controls="mobile-menu"
                    >
                        <Menu className="size-5" />
                    </button>
                </div>
            </nav>

            <MenuDrawer
                open={menuOpen}
                onClose={closeMenu}
                links={navLinks}
                resolveHref={resolveHref}
                studio={studio}
                theme={theme}
                ctaHref={ctaHref}
                returnFocusRef={menuButtonRef}
            />
        </header>
    );
}
