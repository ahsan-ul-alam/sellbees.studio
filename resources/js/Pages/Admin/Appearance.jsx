import { router, useForm } from '@inertiajs/react';
import { ArrowUpRight, Check, CircleAlert, LoaderCircle, Monitor, Palette, RotateCcw, Save, Smartphone, Type, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { contrastRatio, isHex, mixHex, normalizeHex, readableTextOn } from '@/lib/color';
import { themeStylesheet, themeVariables } from '@/lib/theme';
import useUnsavedChangesWarning from '@/lib/useUnsavedChangesWarning';

const WEIGHT_NAMES = { 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Extra bold', 900: 'Black' };

function Section({ id, icon: Icon, title, description, children, action }) {
    return (
        <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-6 flex-col gap-5 rounded-xl border border-bone/10 bg-coal p-5 sm:p-6">
            <header className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                    {Icon && (
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ember/10 text-ember">
                            <Icon className="size-4" />
                        </span>
                    )}
                    <div className="flex flex-col gap-1">
                        <h2 id={`${id}-title`} className="text-sm font-semibold text-bone">
                            {title}
                        </h2>
                        {description && <p className="text-xs leading-relaxed text-mist">{description}</p>}
                    </div>
                </div>
                {action}
            </header>
            {children}
        </section>
    );
}

function Segmented({ label, options, value, onChange, error }) {
    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium text-bone">{label}</legend>
            <div className="flex flex-wrap gap-1.5">
                {options.map((option) => {
                    const isActive = String(option.value) === String(value);

                    return (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => onChange(option.value)}
                            aria-pressed={isActive}
                            className={`rounded-md border px-3 py-1.5 text-xs transition ${
                                isActive ? 'border-ember bg-ember/10 text-bone' : 'border-bone/15 text-mist hover:border-bone/40 hover:text-bone'
                            }`}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </div>
            {error && <p className="text-xs text-red-300">{error}</p>}
        </fieldset>
    );
}

function FontSelect({ id, label, help, fonts, role, value, onChange, sample, error }) {
    const choices = Object.entries(fonts).filter(([, font]) => font.roles.includes(role));
    const font = fonts[value];

    return (
        <div className="flex flex-col gap-2">
            <label htmlFor={id} className="text-sm font-medium text-bone">
                {label}
            </label>
            <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="field">
                {choices.map(([key, choice]) => (
                    <option key={key} value={key}>
                        {choice.family} ({choice.category.toLowerCase()})
                    </option>
                ))}
            </select>
            <p className="truncate rounded-md border border-bone/10 bg-ink px-4 py-3 text-xl text-bone" style={{ fontFamily: font?.stack }} aria-hidden="true">
                {sample}
            </p>
            {error ? <p className="text-xs text-red-300">{error}</p> : help && <p className="text-xs text-mist">{help}</p>}
        </div>
    );
}

function ColorField({ name, color, value, onChange, problem, ratioNote }) {
    const valid = isHex(value);

    return (
        <div className={`flex flex-col gap-2 rounded-lg border p-3 ${problem ? 'border-red-400/40 bg-red-400/[0.04]' : 'border-bone/10 bg-ink/40'}`}>
            <div className="flex items-center gap-3">
                <label className="relative grid size-11 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-md border border-bone/20" style={{ backgroundColor: valid ? value : 'transparent' }}>
                    <span className="sr-only">Pick {color.label}</span>
                    <input type="color" value={valid ? value : '#000000'} onChange={(event) => onChange(event.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
                </label>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <label htmlFor={`color-${name}`} className="truncate text-sm font-medium text-bone">
                        {color.label}
                    </label>
                    <input
                        id={`color-${name}`}
                        value={value}
                        onChange={(event) => onChange(normalizeHex(event.target.value))}
                        spellCheck={false}
                        maxLength={7}
                        aria-invalid={problem ? true : undefined}
                        aria-describedby={`color-${name}-note`}
                        className="w-full rounded-sm border border-line bg-ink/70 px-2.5 py-1.5 font-mono text-xs text-bone uppercase outline-none focus:border-ember"
                    />
                </div>
            </div>
            <p id={`color-${name}-note`} className={`flex items-start gap-1.5 text-[11px] leading-snug ${problem ? 'text-red-300' : 'text-mist'}`}>
                {problem ? <CircleAlert className="mt-px size-3 shrink-0" /> : ratioNote && <Check className="mt-px size-3 shrink-0 text-emerald-300" />}
                <span>{problem ?? ratioNote ?? color.help}</span>
            </p>
        </div>
    );
}

/**
 * The same readability rules as App\Support\Appearance::contrastProblems(),
 * for instant feedback. The server checks again when saving.
 */
function contrastProblems(colors, rules, footerLinkStrength) {
    const problems = {};
    const describe = (what, ratio, minimum) => `Too little contrast for ${what}: ${(Math.floor(ratio * 10) / 10).toFixed(1)}:1 — it needs at least ${minimum}:1.`;

    rules.forEach(({ foreground, background, minimum, what }) => {
        if (problems[foreground] || !isHex(colors[foreground]) || !isHex(colors[background])) {
            return;
        }

        const ratio = contrastRatio(colors[foreground], colors[background]);

        if (ratio < minimum) {
            problems[foreground] = describe(what, ratio, minimum);
        }
    });

    [
        ['primary', 'labels on primary-coloured badges'],
        ['secondary', 'menu links on the header bar'],
    ].forEach(([key, what]) => {
        if (!problems[key] && isHex(colors[key])) {
            const ratio = contrastRatio(readableTextOn(colors[key]), colors[key]);

            if (ratio < 4.5) {
                problems[key] = describe(what, ratio, 4.5);
            }
        }
    });

    if (!problems.footer_text && isHex(colors.footer_text) && isHex(colors.footer)) {
        const ratio = contrastRatio(mixHex(colors.footer_text, colors.footer, footerLinkStrength), colors.footer);

        if (ratio < 4.5) {
            problems.footer_text = describe('footer links (a softer shade of the footer text)', ratio, 4.5);
        }
    }

    return problems;
}

/**
 * A compact page made of the website's own building blocks, themed with the draft.
 */
function ComponentsPreview({ variables, studioName }) {
    return (
        <div className="theme-scope overflow-hidden rounded-lg border border-bone/10" style={variables}>
            <div className="flex items-center justify-between gap-3 border-b border-on-secondary/10 bg-secondary px-4 py-3">
                <span className="truncate text-sm font-semibold text-on-secondary">{studioName}</span>
                <div className="hidden items-center gap-1 sm:flex">
                    {['Work', 'Services', 'Contact'].map((label, index) => (
                        <span key={label} className={`eyebrow rounded-sm px-2.5 py-1.5 font-semibold ${index === 0 ? 'bg-ember text-on-ember' : 'text-on-secondary'}`}>
                            {label}
                        </span>
                    ))}
                </div>
                <span className="btn-primary shrink-0 whitespace-nowrap px-3 py-2 text-[10px]">Start a project</span>
            </div>

            <div className="flex flex-col gap-5 px-5 py-7">
                <p className="eyebrow flex items-center gap-2 text-mist">
                    <span className="size-1.5 rounded-full bg-ember shadow-[0_0_10px_2px_var(--glow-ember)]" />
                    Production studio
                </p>
                <h3 className="headline text-[length:calc(2.6rem*var(--heading-scale,1))] text-bone">
                    Stories that move
                    <br />
                    <span className="text-ember-ink">people to act.</span>
                </h3>
                <p className="max-w-md text-sm leading-relaxed text-mist">
                    We plan, shoot and finish brand films, commercials and product stories — one team from the first idea to the final cut.
                </p>
                <div className="flex flex-wrap gap-3">
                    <span className="btn-primary">
                        Start a project <ArrowUpRight className="size-4" />
                    </span>
                    <span className="btn-ghost">Watch the reel</span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    {[
                        ['01', 'Brand films', 'Story-led films that show what your brand stands for.'],
                        ['02', 'Commercials', 'Spots and cut-downs for every channel.'],
                    ].map(([number, title, text], index) => (
                        <div key={title} className={`flex flex-col gap-2 rounded-md border p-4 ${index === 0 ? 'border-ember/50 bg-oxblood' : 'border-line bg-coal'}`}>
                            <span className="eyebrow text-ember-ink">{number}</span>
                            <span className="headline text-2xl text-bone">{title}</span>
                            <span className="text-sm text-mist">{text}</span>
                        </div>
                    ))}
                </div>

                <label className="flex flex-col gap-2">
                    <span className="eyebrow text-bone/80">Your email</span>
                    <input readOnly tabIndex={-1} value="you@brand.com" className="field" />
                </label>
            </div>

            <div className="site-footer border-t border-bone/10 px-5 py-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex flex-col gap-1.5">
                        <span className="eyebrow text-bone">Contact</span>
                        <span className="text-sm text-mist">hello@studio.com</span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <span className="eyebrow text-bone">Navigate</span>
                        <span className="text-sm text-mist">Work · Services · About</span>
                    </div>
                </div>
                <p className="eyebrow mt-5 border-t border-bone/10 pt-4 text-[10px] text-mist">© {studioName}</p>
            </div>
        </div>
    );
}

const DEVICES = {
    desktop: { width: 1280, label: 'Desktop', icon: Monitor },
    mobile: { width: 390, label: 'Mobile', icon: Smartphone },
};

/**
 * The real home page in a frame, with the draft look layered on top. Only
 * this browser sees it; nothing is saved until "Save appearance".
 */
function WebsitePreview({ variables, fontFaces }) {
    const frameRef = useRef(null);
    const boxRef = useRef(null);
    const [device, setDevice] = useState('desktop');
    const [boxWidth, setBoxWidth] = useState(0);
    const [loaded, setLoaded] = useState(false);
    const height = 620;
    const width = DEVICES[device].width;
    const scale = boxWidth > 0 ? Math.min(1, boxWidth / width) : 1;

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width));
        observer.observe(boxRef.current);

        return () => observer.disconnect();
    }, []);

    const injectDraft = useCallback(() => {
        const document = frameRef.current?.contentDocument;

        if (!document?.head) {
            return;
        }

        let style = document.getElementById('appearance-preview');

        if (!style) {
            style = document.createElement('style');
            style.id = 'appearance-preview';
            document.head.appendChild(style);
        }

        style.textContent = `${fontFaces}\n${themeStylesheet(variables)}`;
    }, [variables, fontFaces]);

    useEffect(injectDraft, [injectDraft]);

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
                <div className="flex gap-1.5">
                    {Object.entries(DEVICES).map(([key, option]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setDevice(key)}
                            aria-pressed={device === key}
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs transition ${
                                device === key ? 'border-ember bg-ember/10 text-bone' : 'border-bone/15 text-mist hover:text-bone'
                            }`}
                        >
                            <option.icon className="size-3.5" />
                            {option.label}
                        </button>
                    ))}
                </div>
                <span className="text-[11px] text-mist">Logos update after saving</span>
            </div>
            <div ref={boxRef} className="relative overflow-hidden rounded-lg border border-bone/10 bg-ink" style={{ height }}>
                {!loaded && (
                    <div className="absolute inset-0 grid place-items-center text-xs text-mist">
                        <LoaderCircle className="size-5 animate-spin" />
                    </div>
                )}
                <iframe
                    ref={frameRef}
                    src="/"
                    title="Website preview with unsaved changes"
                    onLoad={() => {
                        setLoaded(true);
                        injectDraft();
                    }}
                    className="absolute top-0 left-1/2 origin-top border-0"
                    style={{ width, height: height / scale, transform: `translateX(-50%) scale(${scale})` }}
                />
            </div>
        </div>
    );
}

/**
 * Admin → Appearance: the public website's fonts and colours.
 */
export default function Appearance(props) {
    const { settings, defaults, isCustomized, fonts, bodyWeights, colors, contrastRules, footerLinkStrength, presets, textScales, headingScales, headingCases, fontFaces } = props;
    const { studio } = props;
    const { data, setData, put, processing, errors, isDirty, reset, setDefaults } = useForm({
        preset: settings.preset ?? 'custom',
        typography: settings.typography,
        colors: settings.colors,
    });
    const [previewMode, setPreviewMode] = useState('components');

    useUnsavedChangesWarning(isDirty && !processing);

    const problems = useMemo(() => contrastProblems(data.colors, contrastRules, footerLinkStrength), [data.colors, contrastRules, footerLinkStrength]);
    const variables = useMemo(() => themeVariables(data, { fonts, colors }), [data, fonts, colors]);
    const typography = data.typography;
    const headingFont = fonts[typography.heading_font];
    const availableBodyWeights = bodyWeights.filter((weight) => fonts[typography.body_font]?.weights.includes(weight));
    const errorCount = Object.keys(errors).length;

    const setTypography = (field, value) =>
        setData((current) => {
            const next = { ...current.typography, [field]: value };

            if (field === 'heading_font' && !fonts[value].weights.includes(Number(next.heading_weight))) {
                next.heading_weight = fonts[value].headingWeight;
            }

            if (field === 'body_font' && !fonts[value].weights.includes(Number(next.body_weight))) {
                next.body_weight = 400;
            }

            return { ...current, typography: next };
        });

    const setColor = (key, value) => setData((current) => ({ ...current, preset: 'custom', colors: { ...current.colors, [key]: value } }));

    const applyPreset = (key) => setData((current) => ({ ...current, preset: key, colors: { ...presets[key].colors } }));

    const save = (event) => {
        event.preventDefault();
        put('/admin/appearance', {
            preserveScroll: true,
            onSuccess: () => setDefaults(),
        });
    };

    const resetToDefaults = () => {
        if (!window.confirm('Reset the website to the original Sellbees fonts and colours? Your saved appearance will be replaced.')) {
            return;
        }

        router.delete('/admin/appearance', {
            preserveScroll: true,
            onSuccess: () => {
                const original = { preset: defaults.preset, typography: defaults.typography, colors: defaults.colors };
                setData(original);
                setDefaults(original);
            },
        });
    };

    const ratioNote = (key) => {
        const rule = contrastRules.find((candidate) => candidate.foreground === key);

        if (!rule || !isHex(data.colors[key]) || !isHex(data.colors[rule.background])) {
            return null;
        }

        return `${(Math.floor(contrastRatio(data.colors[key], data.colors[rule.background]) * 10) / 10).toFixed(1)}:1 on ${colors[rule.background].label.toLowerCase()} — readable`;
    };

    const actions = (
        <>
            {isDirty && (
                <button type="button" onClick={() => reset()} className="btn-ghost px-4 py-2.5">
                    <Undo2 className="size-4" />
                    Discard changes
                </button>
            )}
            <button type="submit" form="appearance-form" disabled={processing || !isDirty} className="btn-primary px-4 py-2.5 disabled:cursor-not-allowed disabled:opacity-50">
                {processing ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                Save appearance
            </button>
        </>
    );

    return (
        <AdminLayout title="Appearance" subtitle="Fonts and colours of the public website. Preview changes before saving — visitors only see them once saved." actions={actions}>
            {fontFaces && <style>{fontFaces}</style>}

            <form id="appearance-form" onSubmit={save} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
                <div className="flex min-w-0 flex-col gap-6">
                    <nav aria-label="Appearance sections" className="flex flex-wrap gap-2 text-xs">
                        {[
                            ['presets', 'Theme presets'],
                            ['typography', 'Typography'],
                            ['palette', 'Color palette'],
                            ['preview', 'Live preview'],
                            ['reset', 'Reset settings'],
                        ].map(([id, label]) => (
                            <a key={id} href={`#${id}`} className="rounded-full border border-bone/15 px-3 py-1 text-mist transition hover:border-bone/40 hover:text-bone">
                                {label}
                            </a>
                        ))}
                    </nav>

                    {errorCount > 0 && (
                        <p className="flex items-start gap-2 rounded-lg border border-red-400/30 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200" role="alert">
                            <CircleAlert className="mt-0.5 size-4 shrink-0" />
                            {errorCount === 1 ? 'One setting needs attention' : `${errorCount} settings need attention`} — nothing was saved.
                        </p>
                    )}

                    <Section id="presets" icon={Palette} title="Theme presets" description="Start from a ready-made palette, then fine-tune any colour below. Presets change colours only, not fonts.">
                        <div className="grid gap-3 sm:grid-cols-2">
                            {Object.entries(presets).map(([key, preset]) => {
                                const isActive = data.preset === key;

                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => applyPreset(key)}
                                        aria-pressed={isActive}
                                        className={`flex flex-col gap-3 rounded-lg border p-3 text-left transition ${isActive ? 'border-ember bg-ember/[0.06]' : 'border-bone/10 hover:border-bone/30'}`}
                                    >
                                        <span className="flex h-12 overflow-hidden rounded-md border border-bone/10" aria-hidden="true">
                                            {['background', 'surface', 'primary', 'text', 'secondary'].map((colorKey, index) => (
                                                <span key={colorKey} className="h-full" style={{ backgroundColor: preset.colors[colorKey], flex: index === 0 ? 2 : 1 }} />
                                            ))}
                                        </span>
                                        <span className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-medium text-bone">{preset.label}</span>
                                            {isActive && <Check className="size-4 text-ember" />}
                                        </span>
                                        <span className="text-xs text-mist">{preset.description}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </Section>

                    <Section id="typography" icon={Type} title="Typography" description="All fonts are served from this website — no requests to Google or any other font server.">
                        <div className="grid gap-6 lg:grid-cols-2">
                            <FontSelect
                                id="heading_font"
                                label="Heading font"
                                fonts={fonts}
                                role="heading"
                                value={typography.heading_font}
                                onChange={(value) => setTypography('heading_font', value)}
                                sample={typography.heading_case === 'uppercase' ? 'STORIES THAT MOVE' : 'Stories that move'}
                                error={errors['typography.heading_font']}
                            />
                            <FontSelect
                                id="body_font"
                                label="Body font"
                                fonts={fonts}
                                role="body"
                                value={typography.body_font}
                                onChange={(value) => setTypography('body_font', value)}
                                sample="One team, idea to final cut."
                                error={errors['typography.body_font']}
                            />
                        </div>

                        <div className="grid gap-6 lg:grid-cols-2">
                            <Segmented
                                label="Heading weight"
                                options={headingFont.weights.map((weight) => ({ value: weight, label: WEIGHT_NAMES[weight] ?? weight }))}
                                value={typography.heading_weight}
                                onChange={(value) => setTypography('heading_weight', value)}
                                error={errors['typography.heading_weight']}
                            />
                            <Segmented
                                label="Body weight"
                                options={availableBodyWeights.map((weight) => ({ value: weight, label: WEIGHT_NAMES[weight] }))}
                                value={typography.body_weight}
                                onChange={(value) => setTypography('body_weight', value)}
                                error={errors['typography.body_weight']}
                            />
                            <Segmented
                                label="Heading size"
                                options={Object.entries(headingScales).map(([value, label]) => ({ value, label }))}
                                value={typography.heading_scale}
                                onChange={(value) => setTypography('heading_scale', value)}
                                error={errors['typography.heading_scale']}
                            />
                            <Segmented
                                label="Text size"
                                options={Object.entries(textScales).map(([value, label]) => ({ value, label }))}
                                value={typography.text_scale}
                                onChange={(value) => setTypography('text_scale', value)}
                                error={errors['typography.text_scale']}
                            />
                            <Segmented
                                label="Heading letter case"
                                options={Object.entries(headingCases).map(([value, label]) => ({ value, label }))}
                                value={typography.heading_case}
                                onChange={(value) => setTypography('heading_case', value)}
                                error={errors['typography.heading_case']}
                            />
                        </div>

                        <FontSelect
                            id="nav_font"
                            label="Navigation & label font"
                            help="Menu links, buttons and small labels. The monospaced default gives the studio its technical, film-slate feel."
                            fonts={fonts}
                            role="nav"
                            value={typography.nav_font}
                            onChange={(value) => setTypography('nav_font', value)}
                            sample="WORK  ·  SERVICES  ·  START A PROJECT"
                            error={errors['typography.nav_font']}
                        />
                    </Section>

                    <Section
                        id="palette"
                        icon={Palette}
                        title="Color palette"
                        description="Pick a colour or type a hex code. Each text colour is checked against its background (WCAG AA); the website cannot be saved with unreadable combinations."
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            {Object.entries(colors).map(([key, color]) => (
                                <ColorField
                                    key={key}
                                    name={key}
                                    color={color}
                                    value={data.colors[key] ?? ''}
                                    onChange={(value) => setColor(key, value)}
                                    problem={errors[`colors.${key}`] ?? problems[key] ?? (isHex(data.colors[key] ?? '') ? null : 'Use a 6-digit hex colour, like #ffc20e.')}
                                    ratioNote={ratioNote(key)}
                                />
                            ))}
                        </div>
                    </Section>

                    <Section
                        id="reset"
                        icon={RotateCcw}
                        title="Reset settings"
                        description="Go back to the original Sellbees look: Anton headings, Instrument Sans text and brand yellow on black."
                        action={
                            <button
                                type="button"
                                onClick={resetToDefaults}
                                disabled={!isCustomized}
                                className="inline-flex items-center gap-1.5 rounded-md border border-bone/15 px-3 py-2 text-xs text-bone transition hover:border-red-400/60 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <RotateCcw className="size-3.5" />
                                Reset to default
                            </button>
                        }
                    >
                        {!isCustomized && <p className="text-xs text-mist">The website already uses the original look.</p>}
                    </Section>
                </div>

                <aside id="preview" aria-label="Live preview" className="min-w-0 scroll-mt-6 xl:sticky xl:top-6 xl:self-start">
                    <div className="flex flex-col gap-4 rounded-xl border border-bone/10 bg-coal p-4 sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-col gap-0.5">
                                <h2 className="text-sm font-semibold text-bone">Live preview</h2>
                                <p className="text-xs text-mist">{isDirty ? 'Showing unsaved changes — visitors still see the saved look.' : 'Showing the saved look.'}</p>
                            </div>
                            <div className="flex gap-1.5" role="tablist" aria-label="Preview">
                                {[
                                    ['components', 'Components'],
                                    ['website', 'Website'],
                                ].map(([key, label]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        role="tab"
                                        aria-selected={previewMode === key}
                                        onClick={() => setPreviewMode(key)}
                                        className={`rounded-md border px-3 py-1.5 text-xs transition ${
                                            previewMode === key ? 'border-ember bg-ember/10 text-bone' : 'border-bone/15 text-mist hover:text-bone'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {previewMode === 'components' ? (
                            <ComponentsPreview variables={variables} studioName={studio.name} />
                        ) : (
                            <WebsitePreview variables={variables} fontFaces={fontFaces} />
                        )}
                    </div>
                </aside>
            </form>
        </AdminLayout>
    );
}
