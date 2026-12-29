import { Link, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Download, Inbox, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import StatusBadge from '@/Components/admin/StatusBadge';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatDate } from '@/lib/dates';

const SEARCH_DELAY_MS = 350;

/**
 * Inbox of project inquiries sent through the website's contact form.
 */
export default function Index({ inquiries, filters, statuses, counts }) {
    const [search, setSearch] = useState(filters.search);
    const isFirstRender = useRef(true);

    const visit = (next) => {
        const query = { status: filters.status, search: filters.search, ...next };

        router.get('/admin/inquiries', Object.fromEntries(Object.entries(query).filter(([, value]) => value)), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;

            return undefined;
        }

        const timer = setTimeout(() => visit({ search: search.trim() }), SEARCH_DELAY_MS);

        return () => clearTimeout(timer);
    }, [search]);

    const tabs = [{ value: null, label: 'All', count: counts.all }, { value: 'unread', label: 'Unread', count: counts.unread }, ...statuses.map((status) => ({ ...status, count: counts[status.value] ?? 0 }))];

    const exportQuery = new URLSearchParams(Object.entries({ status: filters.status, search: filters.search }).filter(([, value]) => value)).toString();

    return (
        <AdminLayout
            title="Inquiries"
            actions={
                counts.all > 0 && (
                    <a href={`/admin/inquiries/export${exportQuery ? `?${exportQuery}` : ''}`} className="btn-ghost px-4 py-2.5">
                        <Download className="size-4" />
                        Export CSV
                    </a>
                )
            }
        >
            <div className="mb-6 flex flex-col gap-4">
                <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    <div className="flex w-max gap-1 rounded-md border border-bone/10 bg-coal p-1" role="tablist" aria-label="Filter by status">
                        {tabs.map((tab) => {
                            const isActive = (filters.status ?? null) === tab.value;

                            return (
                                <button
                                    key={tab.value ?? 'all'}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => visit({ status: tab.value })}
                                    className={`eyebrow inline-flex items-center gap-2 rounded-sm px-3 py-2 text-[10px] whitespace-nowrap transition ${
                                        isActive ? 'bg-ember font-bold text-on-ember' : 'text-mist hover:bg-bone/5 hover:text-bone'
                                    }`}
                                >
                                    {tab.label}
                                    <span className={`font-sans tracking-normal ${isActive ? 'text-on-ember/70' : 'text-mist/70'}`}>{tab.count}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <label className="relative block sm:max-w-sm">
                    <span className="sr-only">Search inquiries</span>
                    <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-mist" />
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search name, email, company or message"
                        className="field pl-11"
                    />
                </label>
            </div>

            {inquiries.data.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-bone/15 px-6 py-16 text-center">
                    <Inbox className="size-8 text-mist" />
                    <p className="text-base text-bone">{counts.all === 0 ? 'No inquiries yet' : 'Nothing matches these filters'}</p>
                    <p className="max-w-sm text-sm text-mist">
                        {counts.all === 0
                            ? 'Messages sent through the contact form on your website will appear here.'
                            : 'Try another status or clear the search.'}
                    </p>
                </div>
            ) : (
                <ul className="flex flex-col gap-2">
                    {inquiries.data.map((inquiry) => (
                        <li key={inquiry.id}>
                            <Link
                                href={`/admin/inquiries/${inquiry.id}`}
                                className={`group flex flex-col gap-3 rounded-lg border p-4 transition hover:border-ember/50 sm:flex-row sm:items-start sm:gap-5 sm:p-5 ${
                                    inquiry.isUnread ? 'border-ember/30 bg-coal' : 'border-bone/10 bg-ink'
                                }`}
                            >
                                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                                    <span className="flex flex-wrap items-center gap-2">
                                        {inquiry.isUnread && <span className="size-2 shrink-0 rounded-full bg-ember" aria-label="Unread" />}
                                        <span className={`text-base ${inquiry.isUnread ? 'font-semibold text-bone' : 'font-medium text-bone/85'}`}>{inquiry.fullName}</span>
                                        {inquiry.company && <span className="text-sm text-mist">· {inquiry.company}</span>}
                                        <StatusBadge status={inquiry.status} statuses={statuses} />
                                    </span>
                                    <span className="text-sm text-mist">
                                        {inquiry.service}
                                        {inquiry.budget && <> · {inquiry.budget}</>}
                                    </span>
                                    <span className="line-clamp-2 text-sm text-bone/70">{inquiry.excerpt}</span>
                                </span>
                                <span className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                                    <time dateTime={inquiry.receivedAt} className="eyebrow text-[10px] text-mist">
                                        {formatDate(inquiry.receivedAt)}
                                    </time>
                                    <span className="truncate text-xs text-mist">{inquiry.email}</span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            {inquiries.last_page > 1 && (
                <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
                    <p className="eyebrow text-[10px] text-mist">
                        {inquiries.from}–{inquiries.to} of {inquiries.total}
                    </p>
                    <div className="flex gap-2">
                        {inquiries.prev_page_url ? (
                            <Link href={inquiries.prev_page_url} preserveScroll className="btn-ghost px-4 py-2.5">
                                <ChevronLeft className="size-4" />
                                Newer
                            </Link>
                        ) : null}
                        {inquiries.next_page_url ? (
                            <Link href={inquiries.next_page_url} preserveScroll className="btn-ghost px-4 py-2.5">
                                Older
                                <ChevronRight className="size-4" />
                            </Link>
                        ) : null}
                    </div>
                </nav>
            )}
        </AdminLayout>
    );
}
