import { Link, router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, ChevronRight, Eye, EyeOff, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import Toggle from '@/Components/admin/Toggle';
import AdminLayout from '@/Layouts/AdminLayout';

export default function Index({ settings, sections: initialSections }) {
    const [sections, setSections] = useState(initialSections);
    const [saving, setSaving] = useState(false);

    useEffect(() => setSections(initialSections), [initialSections]);

    const saveLayout = (next) => {
        const previous = sections;
        setSections(next);
        setSaving(true);

        router.patch(
            '/admin/sections/layout',
            { order: next.map((section) => section.key), enabled: next.filter((section) => section.enabled).map((section) => section.key) },
            {
                preserveScroll: true,
                preserveState: true,
                onError: () => setSections(previous),
                onHttpException: () => {
                    setSections(previous);

                    return false;
                },
                onFinish: () => setSaving(false),
            },
        );
    };

    const toggle = (key, enabled) => saveLayout(sections.map((section) => (section.key === key ? { ...section, enabled } : section)));

    const move = (index, offset) => {
        const target = index + offset;

        if (target < 0 || target >= sections.length) {
            return;
        }

        const next = [...sections];
        [next[index], next[target]] = [next[target], next[index]];
        saveLayout(next);
    };

    const enabledCount = sections.filter((section) => section.enabled).length;

    return (
        <AdminLayout title="Website sections">
            <Link
                href={`/admin/sections/${settings.key}`}
                className="group mb-8 flex items-center gap-4 rounded-lg border border-bone/10 bg-coal p-5 transition hover:border-ember/50 sm:p-6"
            >
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-oxblood text-ember-ink">
                    <Settings className="size-5" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-base font-medium text-bone">{settings.label}</span>
                    <span className="text-sm text-mist">{settings.description}</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-mist transition group-hover:translate-x-1 group-hover:text-ember-ink" />
            </Link>

            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-mist">
                    Switch sections on or off and use the arrows to change their order on the home page. Changes go live straight away.
                </p>
                <p className="eyebrow shrink-0 text-[10px] text-mist" aria-live="polite">
                    {saving ? 'Saving…' : `${enabledCount} of ${sections.length} shown`}
                </p>
            </div>

            <ol className="flex flex-col gap-2">
                {sections.map((section, index) => (
                    <li
                        key={section.key}
                        className={`flex flex-col gap-4 rounded-lg border p-4 transition sm:flex-row sm:items-center sm:p-5 ${
                            section.enabled ? 'border-bone/10 bg-coal' : 'border-dashed border-bone/10 bg-ink'
                        }`}
                    >
                        <div className="flex min-w-0 flex-1 items-start gap-4">
                            <span className="eyebrow mt-1 w-6 shrink-0 text-ember-ink">{String(index + 1).padStart(2, '0')}</span>
                            <div className="flex min-w-0 flex-col gap-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className={`text-base font-medium ${section.enabled ? 'text-bone' : 'text-mist line-through decoration-bone/30'}`}>{section.label}</span>
                                    {section.enabled ? (
                                        <span className="eyebrow inline-flex items-center gap-1 rounded-full bg-ember/15 px-2 py-0.5 text-[9px] text-ember-ink">
                                            <Eye className="size-3" />
                                            Shown
                                        </span>
                                    ) : (
                                        <span className="eyebrow inline-flex items-center gap-1 rounded-full bg-bone/5 px-2 py-0.5 text-[9px] text-mist">
                                            <EyeOff className="size-3" />
                                            Hidden
                                        </span>
                                    )}
                                    {section.navLabel && <span className="eyebrow text-[9px] text-mist">Menu: {section.navLabel}</span>}
                                </div>
                                <p className="text-sm text-mist">{section.description}</p>
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 pl-10 sm:justify-end sm:pl-0">
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => move(index, -1)}
                                    disabled={index === 0 || saving}
                                    className="grid size-9 place-items-center rounded-sm border border-bone/10 text-bone/80 transition hover:border-bone/30 hover:text-bone disabled:opacity-30"
                                    aria-label={`Move ${section.label} up`}
                                >
                                    <ArrowUp className="size-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => move(index, 1)}
                                    disabled={index === sections.length - 1 || saving}
                                    className="grid size-9 place-items-center rounded-sm border border-bone/10 text-bone/80 transition hover:border-bone/30 hover:text-bone disabled:opacity-30"
                                    aria-label={`Move ${section.label} down`}
                                >
                                    <ArrowDown className="size-4" />
                                </button>
                            </div>
                            <Toggle checked={section.enabled} onChange={(enabled) => toggle(section.key, enabled)} disabled={saving} label={`Show ${section.label}`} />
                            <Link href={`/admin/sections/${section.key}`} className="btn-ghost px-4 py-2.5">
                                Edit
                            </Link>
                        </div>
                    </li>
                ))}
            </ol>
        </AdminLayout>
    );
}
