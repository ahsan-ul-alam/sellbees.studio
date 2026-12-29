import { Head, Link, router, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleCheck, Clapperboard, Cloud, ExternalLink, Inbox, LayoutDashboard, LayoutList, LogOut, Mail, Menu, Palette, Settings, UserCog, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import Logo from '@/Components/Logo';

const TOAST_MS = 4000;

/**
 * Success toast fed by the server's flash data.
 */
function FlashToast() {
    const { flash } = usePage();
    const [message, setMessage] = useState(flash?.success ?? null);

    useEffect(() => router.on('flash', (event) => setMessage(event.detail.flash?.success ?? null)), []);

    useEffect(() => {
        if (!message) {
            return undefined;
        }

        const timer = setTimeout(() => setMessage(null), TOAST_MS);

        return () => clearTimeout(timer);
    }, [message]);

    return (
        <div className="pointer-events-none fixed right-4 bottom-4 z-[70] flex max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6" aria-live="polite">
            <AnimatePresence>
                {message && (
                    <motion.div
                        key={message}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 16 }}
                        className="pointer-events-auto flex items-start gap-3 rounded-md border border-ember/40 bg-coal px-4 py-3 text-sm text-bone shadow-2xl shadow-black/60"
                        role="status"
                    >
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-ember-ink" />
                        <span className="flex-1">{message}</span>
                        <button type="button" onClick={() => setMessage(null)} className="text-mist transition hover:text-bone" aria-label="Dismiss">
                            <X className="size-4" />
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

/**
 * Which sidebar item a URL belongs to.
 */
function activeItem(url) {
    const path = url.split(/[?#]/)[0].replace(/\/+$/, '');

    if (path === '/admin') {
        return 'dashboard';
    }

    if (path.startsWith('/admin/inquiries')) {
        return 'inquiries';
    }

    if (path.startsWith('/admin/projects')) {
        return 'projects';
    }

    if (path.startsWith('/admin/email')) {
        return 'email';
    }

    if (path.startsWith('/admin/appearance')) {
        return 'appearance';
    }

    if (path.startsWith('/admin/account')) {
        return 'account';
    }

    if (path.startsWith('/admin/cloudinary')) {
        return 'cloudinary';
    }

    if (path.startsWith('/admin/sections/site')) {
        return 'settings';
    }

    return 'sections';
}

function initials(name = '') {
    return (
        name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0].toUpperCase())
            .join('') || 'A'
    );
}

/**
 * Sidebar contents, shared by the fixed desktop sidebar and the mobile drawer.
 */
function SidebarNav({ onNavigate }) {
    const { url, props } = usePage();
    const { auth, admin } = props;
    const current = activeItem(url);
    const unread = admin?.unreadInquiries ?? 0;

    const items = [
        { key: 'dashboard', href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
        { key: 'inquiries', href: '/admin/inquiries', label: 'Inquiries', icon: Inbox, badge: unread },
        { key: 'projects', href: '/admin/projects', label: 'Projects', icon: Clapperboard },
        { key: 'sections', href: '/admin/sections', label: 'Sections', icon: LayoutList },
        { key: 'settings', href: '/admin/sections/site', label: 'Site settings', icon: Settings },
        { key: 'appearance', href: '/admin/appearance', label: 'Appearance', icon: Palette },
        { key: 'email', href: '/admin/email', label: 'Email', icon: Mail },
        { key: 'cloudinary', href: '/admin/cloudinary', label: 'Cloudinary', icon: Cloud },
        { key: 'account', href: '/admin/account', label: 'Account', icon: UserCog },
    ];

    return (
        <div className="flex h-full flex-col">
            <div className="flex h-24 items-center px-6">
                <Link href="/admin" onClick={onNavigate} aria-label="Dashboard">
                    <Logo imageClassName="h-12" />
                </Link>
            </div>

            <nav aria-label="Admin" className="flex flex-1 flex-col gap-1 px-3 py-4">
                <p className="eyebrow px-3 pb-2 text-[10px] text-mist/70">Manage</p>
                {items.map(({ key, href, label, icon: Icon, badge }) => {
                    const isActive = current === key;

                    return (
                        <Link
                            key={key}
                            href={href}
                            onClick={onNavigate}
                            aria-current={isActive ? 'page' : undefined}
                            className={`group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition ${
                                isActive ? 'bg-ember/10 font-semibold text-bone' : 'text-mist hover:bg-bone/5 hover:text-bone'
                            }`}
                        >
                            {isActive && <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-ember" aria-hidden="true" />}
                            <Icon className={`size-[18px] shrink-0 ${isActive ? 'text-ember' : 'text-mist group-hover:text-bone'}`} />
                            <span className="flex-1">{label}</span>
                            {badge > 0 && (
                                <span className="grid min-w-5 place-items-center rounded-full bg-ember px-1.5 py-0.5 text-[10px] font-bold text-on-ember" aria-label={`${badge} unread`}>
                                    {badge > 99 ? '99+' : badge}
                                </span>
                            )}
                        </Link>
                    );
                })}

                <p className="eyebrow mt-6 px-3 pb-2 text-[10px] text-mist/70">Website</p>
                <a href="/" target="_blank" rel="noopener" className="group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-mist transition hover:bg-bone/5 hover:text-bone">
                    <ExternalLink className="size-[18px] shrink-0" />
                    View live site
                </a>
            </nav>

            <div className="border-t border-bone/10 p-3">
                <div className="flex items-center gap-1">
                    <Link
                        href="/admin/account"
                        onClick={onNavigate}
                        title="Account and password"
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-3 py-2 transition hover:bg-bone/5"
                    >
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ember text-xs font-bold text-on-ember" aria-hidden="true">
                            {initials(auth?.user?.name)}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-sm font-medium text-bone">{auth?.user?.name}</span>
                            <span className="truncate text-xs text-mist">{auth?.user?.email}</span>
                        </span>
                    </Link>
                    <Link
                        href="/admin/logout"
                        method="post"
                        as="button"
                        className="grid size-9 shrink-0 place-items-center rounded-md text-mist transition hover:bg-bone/5 hover:text-bone"
                        aria-label="Log out"
                        title="Log out"
                    >
                        <LogOut className="size-4" />
                    </Link>
                </div>
            </div>
        </div>
    );
}

/**
 * Admin app shell: a fixed sidebar on desktop, a top bar with a slide-in
 * drawer on mobile, and the page title with its actions above the content.
 */
export default function AdminLayout({ title, subtitle, children, actions }) {
    const { url, props } = usePage();
    const { studio } = props;
    const [drawerOpen, setDrawerOpen] = useState(false);

    useEffect(() => setDrawerOpen(false), [url]);

    useEffect(() => {
        if (!drawerOpen) {
            return undefined;
        }

        const handleKeyDown = (event) => event.key === 'Escape' && setDrawerOpen(false);
        document.addEventListener('keydown', handleKeyDown);

        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [drawerOpen]);

    return (
        <div className="min-h-screen bg-ink text-bone">
            <Head>
                <title>{`${title} · Admin · ${studio.name}`}</title>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-bone/10 bg-coal lg:block">
                <SidebarNav />
            </aside>

            <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-bone/10 bg-coal/95 px-4 backdrop-blur lg:hidden">
                <Link href="/admin" aria-label="Dashboard">
                    <Logo imageClassName="h-8" />
                </Link>
                <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="grid size-10 place-items-center rounded-md border border-bone/15 text-bone"
                    aria-label="Open menu"
                    aria-expanded={drawerOpen}
                >
                    <Menu className="size-5" />
                </button>
            </header>

            <AnimatePresence>
                {drawerOpen && (
                    <div className="fixed inset-0 z-50 lg:hidden">
                        <motion.div className="absolute inset-0 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawerOpen(false)} />
                        <motion.aside
                            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-bone/10 bg-coal"
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                            aria-label="Admin menu"
                        >
                            <button
                                type="button"
                                onClick={() => setDrawerOpen(false)}
                                className="absolute top-5 right-4 z-10 grid size-10 place-items-center rounded-md text-mist hover:text-bone"
                                aria-label="Close menu"
                            >
                                <X className="size-5" />
                            </button>
                            <SidebarNav onNavigate={() => setDrawerOpen(false)} />
                        </motion.aside>
                    </div>
                )}
            </AnimatePresence>

            <div className="lg:pl-64">
                <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
                    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div className="flex flex-col gap-1.5">
                            <h1 className="text-2xl font-semibold tracking-tight text-bone sm:text-3xl">{title}</h1>
                            {subtitle && <p className="text-sm text-mist">{subtitle}</p>}
                        </div>
                        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                    </div>
                    {children}
                </main>
            </div>

            <FlashToast />
        </div>
    );
}
