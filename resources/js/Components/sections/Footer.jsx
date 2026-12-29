import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import Logo from '../Logo';
import { pageLink } from '@/lib/links';

/**
 * Site footer with studio intro, navigation, services, contact and socials.
 */
export default function Footer() {
    const { url, props } = usePage();
    const { studio, theme } = props;
    const isHome = url === '/' || url.startsWith('/#') || url.startsWith('/?');
    const resolveHref = (href) => (isHome ? href : pageLink(href));
    const navLinks = studio.navigation ?? [];
    const services = studio.services ?? [];
    const contactLinks = [
        studio.contact.email && { label: studio.contact.email, href: `mailto:${studio.contact.email}` },
        studio.contact.phone && { label: studio.contact.phone, href: `tel:${studio.contact.phone.replace(/[^\d+]/g, '')}` },
        studio.contact.location && { label: studio.contact.location },
    ].filter(Boolean);
    const year = new Date().getFullYear();

    return (
        <footer className="site-footer relative border-t border-bone/10 bg-ink">
            <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 sm:px-8 md:grid-cols-2 lg:grid-cols-12 lg:py-20">
                <div className="flex flex-col gap-6 lg:col-span-4">
                    <Link href="/" aria-label={`${studio.name} — home`}>
                        <Logo surface={theme?.footerSurface ?? 'dark'} imageClassName="h-16 sm:h-20" />
                    </Link>
                    <p className="max-w-sm text-sm leading-relaxed text-mist">{studio.description}</p>
                    {studio.footerCtaLabel && (
                        <a href={resolveHref(studio.ctaLink || '#contact')} className="btn-ghost self-start">
                            {studio.footerCtaLabel}
                            <ArrowUpRight className="size-4" />
                        </a>
                    )}
                </div>

                <div className="flex flex-col gap-5 lg:col-span-2">
                    {navLinks.length > 0 && <h3 className="eyebrow text-bone">Navigate</h3>}
                    <ul className="flex flex-col gap-3">
                        {navLinks.map((link) => (
                            <li key={link.href + link.label}>
                                <a href={resolveHref(link.href)} className="text-sm text-mist transition hover:text-bone">
                                    {link.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="flex flex-col gap-5 lg:col-span-3">
                    {services.length > 0 && <h3 className="eyebrow text-bone">Services</h3>}
                    <ul className="flex flex-col gap-3">
                        {services.map((service, index) => (
                            <li key={index}>
                                <a href={resolveHref('#services')} className="text-sm text-mist transition hover:text-bone">
                                    {service}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="flex flex-col gap-5 lg:col-span-3">
                    <h3 className="eyebrow text-bone">Contact</h3>
                    <ul className="flex flex-col gap-3 text-sm text-mist">
                        {contactLinks.map((item) => (
                            <li key={item.label}>
                                {item.href ? (
                                    <a href={item.href} className="transition hover:text-bone">
                                        {item.label}
                                    </a>
                                ) : (
                                    item.label
                                )}
                            </li>
                        ))}
                    </ul>
                    <ul className="flex flex-wrap gap-2">
                        {studio.socials.map((social, index) => (
                            <li key={index}>
                                <a
                                    href={social.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="eyebrow inline-flex rounded-full border border-bone/15 px-3 py-1.5 text-[10px] text-bone/70 transition hover:border-ember hover:text-bone"
                                >
                                    {social.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            <div className="overflow-hidden border-t border-bone/5">
                <p className="ghost-text mx-auto max-w-[1440px] translate-y-[18%] px-4 text-center text-[12.5vw] leading-none whitespace-nowrap lg:text-[11rem]" aria-hidden="true">
                    {studio.name}
                </p>
            </div>

            <div className="border-t border-bone/10">
                <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-6 text-mist sm:flex-row sm:items-center sm:justify-between sm:px-8">
                    <p className="eyebrow text-[10px]">
                        © {year} {studio.name}. All rights reserved.
                    </p>
                    <p className="eyebrow text-[10px]">{studio.tagline}</p>
                </div>
            </div>
        </footer>
    );
}
