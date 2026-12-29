import { Link, usePage } from '@inertiajs/react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Eye, EyeOff, Inbox, LayoutList, Mail, Minus, Settings, Table2, Trophy, BarChart3 } from 'lucide-react';
import { useState } from 'react';
import StatusBadge from '@/Components/admin/StatusBadge';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatDate, formatDateTime } from '@/lib/dates';

const numberFormat = new Intl.NumberFormat();
const dayFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
const longDayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

/**
 * Parse a "YYYY-MM-DD" day as a local date, so it never shifts a day across time zones.
 */
function parseDay(day) {
    const [year, month, date] = day.split('-').map(Number);

    return new Date(year, month - 1, date);
}

function greeting() {
    const hour = new Date().getHours();

    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

function Card({ title, description, action, children, className = '' }) {
    return (
        <section className={`flex flex-col rounded-xl border border-bone/10 bg-coal ${className}`}>
            {(title || action) && (
                <header className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-sm font-semibold text-bone">{title}</h2>
                        {description && <p className="text-xs text-mist">{description}</p>}
                    </div>
                    {action}
                </header>
            )}
            <div className="flex flex-1 flex-col px-5 pt-4 pb-5 sm:px-6 sm:pb-6">{children}</div>
        </section>
    );
}

/**
 * Change against the previous period: arrow, signed amount and what it is compared with.
 */
function Delta({ current, previous }) {
    const change = current - previous;
    const Icon = change > 0 ? ArrowUpRight : change < 0 ? ArrowDownRight : Minus;
    const tone = change > 0 ? 'text-emerald-300' : change < 0 ? 'text-red-300' : 'text-mist';

    return (
        <span className="flex items-center gap-1 text-xs text-mist">
            <span className={`inline-flex items-center gap-0.5 font-semibold ${tone}`}>
                <Icon className="size-3.5" />
                {change > 0 ? `+${change}` : change}
            </span>
            vs previous 7 days
        </span>
    );
}

function StatTile({ label, value, icon: Icon, footer, highlight = false }) {
    return (
        <div className={`flex flex-col gap-3 rounded-xl border p-5 ${highlight ? 'border-ember/40 bg-ember/[0.07]' : 'border-bone/10 bg-coal'}`}>
            <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-mist">{label}</span>
                <span className={`grid size-8 place-items-center rounded-lg ${highlight ? 'bg-ember text-on-ember' : 'bg-bone/5 text-mist'}`}>
                    <Icon className="size-4" />
                </span>
            </div>
            <span className="text-3xl font-semibold tracking-tight text-bone">{value}</span>
            <div className="min-h-4">{footer}</div>
        </div>
    );
}

/**
 * Clean axis maximum and tick values for a count axis.
 */
function countTicks(max) {
    const step = Math.max(1, Math.ceil(max / 4));
    const top = Math.max(4, step * 4);

    return { top, ticks: [0, 1, 2, 3, 4].map((index) => (index * top) / 4) };
}

/**
 * Inquiries per day as columns: one series in the brand yellow, hairline
 * grid, hover/focus tooltip, and a table view with every value.
 */
function TrendChart({ trend }) {
    const [active, setActive] = useState(null);
    const [showTable, setShowTable] = useState(false);
    const total = trend.reduce((sum, day) => sum + day.count, 0);
    const { top, ticks } = countTicks(Math.max(...trend.map((day) => day.count)));
    const lastIndex = trend.length - 1;
    const activeDay = active === null ? null : trend[active];

    return (
        <Card
            title="Inquiries, last 30 days"
            description={`${numberFormat.format(total)} in total`}
            className="lg:col-span-2"
            action={
                <button
                    type="button"
                    onClick={() => setShowTable((value) => !value)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-bone/10 px-2.5 py-1.5 text-xs text-mist transition hover:border-bone/30 hover:text-bone"
                    aria-pressed={showTable}
                >
                    {showTable ? <BarChart3 className="size-3.5" /> : <Table2 className="size-3.5" />}
                    {showTable ? 'Chart' : 'Table'}
                </button>
            }
        >
            {showTable ? (
                <div className="max-h-64 overflow-y-auto rounded-md border border-bone/10">
                    <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-coal text-left text-xs text-mist">
                            <tr>
                                <th className="px-3 py-2 font-medium">Day</th>
                                <th className="px-3 py-2 text-right font-medium">Inquiries</th>
                            </tr>
                        </thead>
                        <tbody className="tabular-nums">
                            {[...trend].reverse().map((day) => (
                                <tr key={day.date} className="border-t border-bone/5">
                                    <td className="px-3 py-1.5 text-bone/85">{longDayFormat.format(parseDay(day.date))}</td>
                                    <td className="px-3 py-1.5 text-right text-bone">{day.count}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="flex gap-3">
                    <div className="flex h-48 flex-col justify-between pb-0 text-right text-[11px] text-mist tabular-nums" aria-hidden="true">
                        {[...ticks].reverse().map((tick) => (
                            <span key={tick} className="-my-1.5 leading-3">
                                {tick}
                            </span>
                        ))}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <div className="relative h-48" onMouseLeave={() => setActive(null)}>
                            {ticks.map((tick) => (
                                <span key={tick} className="absolute inset-x-0 h-px bg-bone/[0.07]" style={{ bottom: `${(tick / top) * 100}%` }} aria-hidden="true" />
                            ))}

                            <ol className="absolute inset-0 flex items-end gap-[2px]" aria-label="Inquiries per day">
                                {trend.map((day, index) => (
                                    <li
                                        key={day.date}
                                        tabIndex={0}
                                        onMouseEnter={() => setActive(index)}
                                        onFocus={() => setActive(index)}
                                        onBlur={() => setActive(null)}
                                        aria-label={`${longDayFormat.format(parseDay(day.date))}: ${day.count} ${day.count === 1 ? 'inquiry' : 'inquiries'}`}
                                        className="group flex h-full min-w-0 flex-1 cursor-default items-end justify-center rounded-sm outline-none focus-visible:bg-bone/5"
                                    >
                                        <span
                                            className={`block w-full max-w-6 rounded-t-[4px] transition-opacity ${index === lastIndex ? 'bg-ember' : 'bg-ember/80'} ${
                                                active !== null && active !== index ? 'opacity-40' : ''
                                            }`}
                                            style={{ height: day.count > 0 ? `${(day.count / top) * 100}%` : 0 }}
                                        />
                                    </li>
                                ))}
                            </ol>

                            {activeDay && (
                                <div
                                    className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md border border-bone/15 bg-ink px-3 py-2 text-xs whitespace-nowrap shadow-xl shadow-black/50"
                                    style={{ left: `${((active + 0.5) / trend.length) * 100}%` }}
                                    role="status"
                                >
                                    <span className="block text-mist">{longDayFormat.format(parseDay(activeDay.date))}</span>
                                    <span className="flex items-center gap-1.5 font-semibold text-bone">
                                        <span className="size-2 rounded-full bg-ember" aria-hidden="true" />
                                        {activeDay.count} {activeDay.count === 1 ? 'inquiry' : 'inquiries'}
                                    </span>
                                </div>
                            )}

                            {total === 0 && (
                                <div className="absolute inset-0 grid place-items-center">
                                    <p className="rounded-md bg-coal px-3 py-1.5 text-sm text-mist">No inquiries in the last 30 days</p>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-between text-[11px] text-mist" aria-hidden="true">
                            <span>{dayFormat.format(parseDay(trend[0].date))}</span>
                            <span>{dayFormat.format(parseDay(trend[Math.floor(lastIndex / 2)].date))}</span>
                            <span>Today</span>
                        </div>
                    </div>
                </div>
            )}
        </Card>
    );
}

/**
 * Ranked horizontal bars: name on the left, one yellow bar, the count at its tip.
 */
function BarList({ rows, emptyText }) {
    const max = Math.max(1, ...rows.map((row) => row.count));

    if (rows.length === 0) {
        return <p className="py-6 text-center text-sm text-mist">{emptyText}</p>;
    }

    return (
        <ul className="flex flex-col gap-3.5">
            {rows.map((row) => (
                <li key={row.label} className="flex flex-col gap-1.5">
                    <span className="flex items-center justify-between gap-3 text-sm">
                        <span className="truncate text-bone/85">{row.label}</span>
                        <span className="font-semibold text-bone tabular-nums">{row.count}</span>
                    </span>
                    <span className="block h-2 rounded-sm bg-bone/[0.06]" aria-hidden="true">
                        <span className="block h-full rounded-r-[4px] bg-ember" style={{ width: row.count > 0 ? `max(${(row.count / max) * 100}%, 4px)` : 0 }} />
                    </span>
                </li>
            ))}
        </ul>
    );
}

export default function Dashboard({ stats, trend, pipeline, services, recent, statuses, emailNotifications, website }) {
    const { auth } = usePage().props;
    const firstName = (auth?.user?.name ?? '').split(/\s+/)[0];

    return (
        <AdminLayout
            title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
            subtitle="Here's what's happening with your studio's website."
            actions={
                <>
                    <Link href="/admin/sections" className="btn-ghost px-4 py-2.5">
                        <LayoutList className="size-4" />
                        Edit website
                    </Link>
                    <Link href="/admin/inquiries?status=unread" className="btn-primary px-4 py-2.5">
                        <Inbox className="size-4" />
                        {stats.unread > 0 ? `${stats.unread} unread` : 'Inquiries'}
                    </Link>
                </>
            }
        >
            <div className="flex flex-col gap-6">
                {!emailNotifications && (
                    <Link
                        href="/admin/email"
                        className="group flex items-center gap-4 rounded-xl border border-ember/30 bg-ember/[0.06] px-5 py-4 transition hover:border-ember/60"
                    >
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ember text-on-ember">
                            <Mail className="size-4" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                            <span className="text-sm font-semibold text-bone">Get new inquiries by email</span>
                            <span className="text-xs text-mist">Right now they only appear here. Add your SMTP account to be emailed the moment one arrives.</span>
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-mist transition group-hover:translate-x-1 group-hover:text-ember" />
                    </Link>
                )}

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatTile
                        label="New this week"
                        value={numberFormat.format(stats.thisWeek)}
                        icon={Inbox}
                        highlight
                        footer={<Delta current={stats.thisWeek} previous={stats.previousWeek} />}
                    />
                    <StatTile
                        label="Unread"
                        value={numberFormat.format(stats.unread)}
                        icon={Mail}
                        footer={
                            stats.unread > 0 ? (
                                <Link href="/admin/inquiries?status=unread" className="inline-flex items-center gap-1 text-xs text-ember hover:underline">
                                    Read them now <ArrowRight className="size-3" />
                                </Link>
                            ) : (
                                <span className="text-xs text-mist">You're all caught up</span>
                            )
                        }
                    />
                    <StatTile label="All inquiries" value={numberFormat.format(stats.total)} icon={BarChart3} footer={<span className="text-xs text-mist">Since the site went live</span>} />
                    <StatTile
                        label="Projects won"
                        value={numberFormat.format(stats.won)}
                        icon={Trophy}
                        footer={
                            <span className="text-xs text-mist">{stats.winRate === null ? 'Win rate shows once leads are won or closed' : `${stats.winRate}% of decided leads`}</span>
                        }
                    />
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <TrendChart trend={trend} />

                    <Card title="Pipeline" description="Every inquiry by status">
                        <BarList rows={pipeline} emptyText="No inquiries yet" />
                    </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <Card
                        title="Latest inquiries"
                        className="lg:col-span-2"
                        action={
                            <Link href="/admin/inquiries" className="inline-flex items-center gap-1 text-xs text-mist transition hover:text-bone">
                                View all <ArrowRight className="size-3.5" />
                            </Link>
                        }
                    >
                        {recent.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
                                <Inbox className="size-7 text-mist" />
                                <p className="text-sm text-bone">No inquiries yet</p>
                                <p className="max-w-xs text-xs text-mist">Messages from the contact form on your website will show up here.</p>
                            </div>
                        ) : (
                            <ul className="-mx-2 flex flex-col">
                                {recent.map((inquiry) => (
                                    <li key={inquiry.id}>
                                        <Link href={`/admin/inquiries/${inquiry.id}`} className="flex items-center gap-3 rounded-md px-2 py-2.5 transition hover:bg-bone/5">
                                            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-bone/5 text-xs font-semibold text-bone">
                                                {inquiry.fullName.slice(0, 1).toUpperCase()}
                                            </span>
                                            <span className="flex min-w-0 flex-1 flex-col">
                                                <span className="flex items-center gap-2">
                                                    <span className={`truncate text-sm ${inquiry.isUnread ? 'font-semibold text-bone' : 'text-bone/85'}`}>{inquiry.fullName}</span>
                                                    {inquiry.isUnread && <span className="size-1.5 shrink-0 rounded-full bg-ember" aria-label="Unread" />}
                                                </span>
                                                <span className="truncate text-xs text-mist">{inquiry.service}</span>
                                            </span>
                                            <StatusBadge status={inquiry.status} statuses={statuses} />
                                            <time dateTime={inquiry.receivedAt} className="hidden w-20 shrink-0 text-right text-xs text-mist sm:block">
                                                {formatDate(inquiry.receivedAt)}
                                            </time>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>

                    <Card title="Most requested services" description="Across all inquiries">
                        <BarList rows={services} emptyText="No inquiries yet" />
                    </Card>
                </div>

                <Card
                    title="Website"
                    description={`${website.shown} of ${website.total} sections shown${website.lastEditedAt ? ` · last edited ${formatDateTime(website.lastEditedAt)}` : ''}`}
                    action={
                        <div className="flex gap-2">
                            <Link href="/admin/sections/site" className="inline-flex items-center gap-1.5 rounded-md border border-bone/10 px-2.5 py-1.5 text-xs text-mist transition hover:border-bone/30 hover:text-bone">
                                <Settings className="size-3.5" />
                                Settings
                            </Link>
                            <Link href="/admin/sections" className="inline-flex items-center gap-1.5 rounded-md border border-bone/10 px-2.5 py-1.5 text-xs text-mist transition hover:border-bone/30 hover:text-bone">
                                <LayoutList className="size-3.5" />
                                Manage
                            </Link>
                        </div>
                    }
                >
                    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {website.sections.map((section) => (
                            <li key={section.key}>
                                <Link
                                    href={`/admin/sections/${section.key}`}
                                    className={`flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm transition hover:border-ember/50 ${
                                        section.enabled ? 'border-bone/10 text-bone/85' : 'border-dashed border-bone/10 text-mist'
                                    }`}
                                >
                                    {section.enabled ? <Eye className="size-3.5 shrink-0 text-ember" /> : <EyeOff className="size-3.5 shrink-0" />}
                                    <span className="truncate">{section.label}</span>
                                    <span className="sr-only">{section.enabled ? '(shown)' : '(hidden)'}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
        </AdminLayout>
    );
}
