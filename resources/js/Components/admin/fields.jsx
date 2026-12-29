import { useHttp, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowUp, ChevronDown, CircleAlert, ImageOff, LoaderCircle, Plus, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Toggle from './Toggle';
import { resolveImage } from '@/lib/media';
import { youtubeId, youtubeThumbnail } from '@/lib/youtube';

/**
 * Immutably set a value at a path such as ['items', 2, 'title'].
 */
export function setIn(target, path, value) {
    if (path.length === 0) {
        return value;
    }

    const [head, ...rest] = path;
    const copy = Array.isArray(target) ? [...target] : { ...(target ?? {}) };
    copy[head] = setIn(copy[head], rest, value);

    return copy;
}

/**
 * The value a new list item starts with, built from its fields' defaults.
 */
function newItem(fields) {
    return Object.fromEntries(
        Object.entries(fields).map(([name, field]) => {
            if (field.default !== undefined && field.default !== null) {
                return [name, field.default];
            }

            return [name, ['tags', 'images', 'list'].includes(field.type) ? [] : field.type === 'toggle' ? false : field.type === 'number' ? 0 : ''];
        }),
    );
}

const errorKey = (path) => ['content', ...path].join('.');

/**
 * Count the validation errors under a path, so collapsed items can flag them.
 */
function errorsUnder(errors, path) {
    const prefix = `${errorKey(path)}.`;

    return Object.keys(errors).filter((key) => key === errorKey(path) || key.startsWith(prefix)).length;
}

function FieldError({ id, message }) {
    if (!message) {
        return null;
    }

    return (
        <p id={id} className="flex items-center gap-1.5 text-xs text-ember-ink" role="alert">
            <CircleAlert className="size-3.5 shrink-0" />
            {message}
        </p>
    );
}

function Label({ htmlFor, field, as: Component = 'label' }) {
    return (
        <Component {...(Component === 'label' ? { htmlFor } : {})} className="eyebrow text-bone/80">
            {field.label}
            {field.required && <span className="text-ember-ink"> *</span>}
        </Component>
    );
}

function Help({ text }) {
    return text ? <p className="text-xs leading-relaxed text-mist">{text}</p> : null;
}

const inputClass = (hasError) => `field ${hasError ? 'border-ember/70' : ''}`;

function ImagePreview({ value }) {
    const { media } = usePage().props;
    const image = resolveImage(value, media);
    const [failedSrc, setFailedSrc] = useState(null);

    if (!image || failedSrc === image.small) {
        return (
            <span className="grid size-16 shrink-0 place-items-center rounded-sm border border-bone/10 bg-ink text-mist">
                <ImageOff className="size-5" />
            </span>
        );
    }

    return (
        <img
            src={image.small}
            alt=""
            onError={() => setFailedSrc(image.small)}
            className="size-16 shrink-0 rounded-sm border border-bone/10 bg-ink object-cover"
        />
    );
}

const UPLOAD_TYPES = 'image/jpeg,image/png,image/webp,image/gif,image/avif';

/**
 * Upload button for an image field: sends the chosen (or dropped) file to
 * /admin/media, which stores it on Cloudinary when set up, otherwise on
 * this website, and puts the returned link in the field.
 */
function useImageUpload(onUploaded) {
    const { data, setData, post, processing, progress, errors, clearErrors } = useHttp({ file: null });
    const onUploadedRef = useRef(onUploaded);
    onUploadedRef.current = onUploaded;

    useEffect(() => {
        if (!data.file) {
            return;
        }

        post('/admin/media', {
            onSuccess: (response) => onUploadedRef.current(response.url),
            onFinish: () => setData('file', null),
        });
    }, [data.file]);

    const upload = (file) => {
        if (file) {
            clearErrors();
            setData('file', file);
        }
    };

    return { upload, processing, percentage: progress?.percentage ?? null, error: errors.file };
}

function ImageInput({ id, value, onChange, hasError, describedBy }) {
    const { admin } = usePage().props;
    const fileInput = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const { upload, processing, percentage, error } = useImageUpload(onChange);
    const destination = admin?.uploadsTo === 'cloudinary' ? 'Cloudinary' : 'this website';

    const handleDrop = (event) => {
        event.preventDefault();
        setIsDragging(false);
        upload(event.dataTransfer.files?.[0]);
    };

    return (
        <div className="flex flex-col gap-2">
            <div
                className={`flex items-center gap-3 rounded-md transition ${isDragging ? 'bg-ember/10 ring-2 ring-ember/60 ring-offset-4 ring-offset-coal' : ''}`}
                onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
            >
                <span className="relative shrink-0">
                    <ImagePreview value={value} />
                    {processing && (
                        <span className="absolute inset-0 grid place-items-center rounded-sm bg-ink/80 text-[10px] font-bold text-ember">
                            {percentage !== null ? `${percentage}%` : <LoaderCircle className="size-4 animate-spin" />}
                        </span>
                    )}
                </span>
                <input
                    id={id}
                    type="text"
                    value={value ?? ''}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder="Upload, drop an image, or paste a link"
                    aria-invalid={hasError ? true : undefined}
                    aria-describedby={describedBy}
                    className={`${inputClass(hasError)} min-w-0 flex-1`}
                    spellCheck={false}
                />
                <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    disabled={processing}
                    className="inline-flex h-12 shrink-0 items-center gap-2 rounded-sm border border-ember/50 bg-ember/10 px-3 text-xs font-bold text-ember transition hover:bg-ember hover:text-on-ember disabled:cursor-wait disabled:opacity-60 sm:px-4"
                    title={`Upload to ${destination}`}
                >
                    {processing ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />}
                    <span className="hidden sm:inline">{processing ? 'Uploading' : 'Upload'}</span>
                    <span className="sr-only sm:hidden">Upload image</span>
                </button>
                <input
                    ref={fileInput}
                    type="file"
                    accept={UPLOAD_TYPES}
                    className="hidden"
                    onChange={(event) => {
                        upload(event.target.files?.[0]);
                        event.target.value = '';
                    }}
                />
            </div>
            {error ? (
                <p className="flex items-center gap-1.5 text-xs text-red-300" role="alert">
                    <CircleAlert className="size-3.5 shrink-0" />
                    {error}
                </p>
            ) : (
                <p className="text-[11px] text-mist/80">JPG, PNG, WebP, GIF or AVIF up to 10 MB · uploads go to {destination}</p>
            )}
        </div>
    );
}

function YouTubeInput({ id, value, onChange, hasError, describedBy }) {
    const videoId = youtubeId(value);

    return (
        <div className="flex items-center gap-3">
            {videoId ? (
                <img src={youtubeThumbnail(videoId)} alt="" className="aspect-video h-16 shrink-0 rounded-sm border border-bone/10 object-cover" />
            ) : (
                <span className="grid aspect-video h-16 shrink-0 place-items-center rounded-sm border border-bone/10 bg-ink text-[10px] text-mist">No video</span>
            )}
            <input
                id={id}
                type="url"
                value={value ?? ''}
                onChange={(event) => onChange(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
                aria-invalid={hasError ? true : undefined}
                aria-describedby={describedBy}
                className={`${inputClass(hasError)} min-w-0 flex-1`}
                spellCheck={false}
            />
        </div>
    );
}

function MoveButtons({ index, count, onMove, onRemove, label }) {
    const buttonClass = 'grid size-8 place-items-center rounded-sm border border-bone/10 text-bone/70 transition hover:border-bone/30 hover:text-bone disabled:opacity-30';

    return (
        <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => onMove(index, -1)} disabled={index === 0} className={buttonClass} aria-label={`Move ${label} up`}>
                <ArrowUp className="size-3.5" />
            </button>
            <button type="button" onClick={() => onMove(index, 1)} disabled={index === count - 1} className={buttonClass} aria-label={`Move ${label} down`}>
                <ArrowDown className="size-3.5" />
            </button>
            <button
                type="button"
                onClick={() => onRemove(index)}
                className="grid size-8 place-items-center rounded-sm border border-bone/10 text-bone/70 transition hover:border-ember hover:text-ember-ink"
                aria-label={`Remove ${label}`}
            >
                <Trash2 className="size-3.5" />
            </button>
        </div>
    );
}

const move = (items, index, offset) => {
    const target = index + offset;

    if (target < 0 || target >= items.length) {
        return items;
    }

    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];

    return next;
};

/**
 * A list of plain values: "tags" (short texts) or "images".
 */
function ValueList({ field, path, value, onChange, errors }) {
    const items = Array.isArray(value) ? value : [];
    const isImages = field.type === 'images';
    const max = field.max ?? 30;
    const itemLabel = isImages ? 'image' : 'entry';

    return (
        <div className="flex flex-col gap-2">
            {items.length === 0 && <p className="text-xs text-mist">Nothing added yet.</p>}
            {items.map((item, index) => {
                const id = `${path.join('-')}-${index}`;
                const message = errors[errorKey([...path, index])];

                return (
                    <div key={index} className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <div className="min-w-0 flex-1">
                                {isImages ? (
                                    <ImageInput id={id} value={item} onChange={(next) => onChange(setIn(items, [index], next))} hasError={Boolean(message)} />
                                ) : (
                                    <input
                                        id={id}
                                        type="text"
                                        value={item ?? ''}
                                        onChange={(event) => onChange(setIn(items, [index], event.target.value))}
                                        aria-label={`${field.label} ${index + 1}`}
                                        aria-invalid={message ? true : undefined}
                                        className={inputClass(Boolean(message))}
                                    />
                                )}
                            </div>
                            <MoveButtons
                                index={index}
                                count={items.length}
                                label={`${itemLabel} ${index + 1}`}
                                onMove={(from, offset) => onChange(move(items, from, offset))}
                                onRemove={(at) => onChange(items.filter((_, itemIndex) => itemIndex !== at))}
                            />
                        </div>
                        <FieldError message={message} />
                    </div>
                );
            })}
            {items.length < max && (
                <button
                    type="button"
                    onClick={() => onChange([...items, ''])}
                    className="eyebrow inline-flex items-center gap-2 self-start rounded-sm border border-dashed border-bone/20 px-3 py-2 text-[10px] text-bone/80 transition hover:border-ember hover:text-bone"
                >
                    <Plus className="size-3.5 text-ember-ink" />
                    Add {itemLabel}
                </button>
            )}
        </div>
    );
}

function ListItem({ field, path, item, index, count, errors, onChange, onMove, onRemove }) {
    const itemErrors = errorsUnder(errors, path);
    const [isOpen, setIsOpen] = useState(false);
    const title = String(item?.[field.item_label] ?? '').trim() || `Item ${index + 1}`;
    const isExpanded = isOpen || itemErrors > 0;
    const panelId = `${path.join('-')}-panel`;

    return (
        <li className={`rounded-md border ${itemErrors ? 'border-ember/60' : 'border-bone/10'} bg-ink`}>
            <div className="flex items-center gap-2 p-2 pl-3">
                <button
                    type="button"
                    onClick={() => setIsOpen(!isExpanded)}
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                    <ChevronDown className={`size-4 shrink-0 text-mist transition ${isExpanded ? 'rotate-180' : ''}`} />
                    <span className="eyebrow shrink-0 text-[10px] text-ember-ink">{String(index + 1).padStart(2, '0')}</span>
                    <span className="truncate text-sm text-bone">{title}</span>
                    {itemErrors > 0 && <span className="eyebrow shrink-0 text-[9px] text-ember-ink">Needs attention</span>}
                </button>
                <MoveButtons index={index} count={count} label={title} onMove={onMove} onRemove={onRemove} />
            </div>
            {isExpanded && (
                <div id={panelId} className="grid gap-5 border-t border-bone/10 p-4 sm:grid-cols-2">
                    {Object.entries(field.fields).map(([name, subField]) => (
                        <FieldControl
                            key={name}
                            field={subField}
                            path={[...path, name]}
                            value={item?.[name]}
                            errors={errors}
                            onChange={(next) => onChange({ ...item, [name]: next })}
                        />
                    ))}
                </div>
            )}
        </li>
    );
}

/**
 * Repeating items, each with its own fields.
 */
function ListField({ field, path, value, onChange, errors }) {
    const items = Array.isArray(value) ? value : [];
    const max = field.max ?? 30;
    const min = field.min ?? 0;
    const listError = errors[errorKey(path)];

    return (
        <div className="flex flex-col gap-2">
            {items.length === 0 && <p className="text-xs text-mist">Nothing added yet.</p>}
            <ol className="flex flex-col gap-2">
                {items.map((item, index) => (
                    <ListItem
                        key={index}
                        field={field}
                        path={[...path, index]}
                        item={item}
                        index={index}
                        count={items.length}
                        errors={errors}
                        onChange={(next) => onChange(setIn(items, [index], next))}
                        onMove={(from, offset) => onChange(move(items, from, offset))}
                        onRemove={(at) => {
                            if (items.length <= min) {
                                window.alert(`Keep at least ${min} ${min === 1 ? 'item' : 'items'} in this list.`);

                                return;
                            }

                            onChange(items.filter((_, itemIndex) => itemIndex !== at));
                        }}
                    />
                ))}
            </ol>
            <FieldError message={listError} />
            {items.length < max ? (
                <button
                    type="button"
                    onClick={() => onChange([...items, newItem(field.fields)])}
                    className="eyebrow inline-flex items-center gap-2 self-start rounded-sm border border-dashed border-bone/20 px-3 py-2 text-[10px] text-bone/80 transition hover:border-ember hover:text-bone"
                >
                    <Plus className="size-3.5 text-ember-ink" />
                    Add item
                </button>
            ) : (
                <p className="text-xs text-mist">Maximum of {max} reached.</p>
            )}
        </div>
    );
}

/**
 * One form control for a field definition from config/sections.php.
 */
export function FieldControl({ field, path, value, onChange, errors }) {
    const id = `field-${path.join('-')}`;
    const message = errors[errorKey(path)];
    const errorId = message ? `${id}-error` : undefined;
    const isWide = ['textarea', 'list', 'tags', 'images'].includes(field.type);
    const wrapperClass = `flex flex-col gap-2 ${isWide ? 'sm:col-span-2' : ''}`;

    if (field.type === 'toggle') {
        return (
            <div className={`${wrapperClass} sm:col-span-2`}>
                <div className="flex items-center justify-between gap-4 rounded-md border border-bone/10 bg-ink/60 px-4 py-3">
                    <div className="flex flex-col gap-1">
                        <span id={`${id}-label`} className="text-sm text-bone">
                            {field.label}
                        </span>
                        <Help text={field.help} />
                    </div>
                    <Toggle id={id} checked={Boolean(value)} onChange={onChange} label={field.label} />
                </div>
                <FieldError id={errorId} message={message} />
            </div>
        );
    }

    if (field.type === 'list' || field.type === 'tags' || field.type === 'images') {
        const Component = field.type === 'list' ? ListField : ValueList;

        return (
            <fieldset className={wrapperClass}>
                <Label field={field} as="legend" />
                <Help text={field.help} />
                <div className="mt-1">
                    <Component field={field} path={path} value={value} onChange={onChange} errors={errors} />
                </div>
                {field.type !== 'list' && <FieldError message={message} />}
            </fieldset>
        );
    }

    const common = {
        id,
        'aria-invalid': message ? true : undefined,
        'aria-describedby': errorId,
    };

    let control;

    switch (field.type) {
        case 'textarea':
            control = <textarea {...common} rows={4} value={value ?? ''} onChange={(event) => onChange(event.target.value)} className={inputClass(Boolean(message))} />;
            break;
        case 'number':
            control = (
                <input
                    {...common}
                    type="number"
                    value={value ?? ''}
                    onChange={(event) => onChange(event.target.value === '' ? '' : Number(event.target.value))}
                    className={inputClass(Boolean(message))}
                />
            );
            break;
        case 'image':
            control = <ImageInput id={id} value={value} onChange={onChange} hasError={Boolean(message)} describedBy={errorId} />;
            break;
        case 'youtube':
            control = <YouTubeInput id={id} value={value} onChange={onChange} hasError={Boolean(message)} describedBy={errorId} />;
            break;
        case 'link':
            control = (
                <input
                    {...common}
                    type="text"
                    value={value ?? ''}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder="#contact, /work/… or https://…"
                    spellCheck={false}
                    className={inputClass(Boolean(message))}
                />
            );
            break;
        default:
            control = <input {...common} type="text" value={value ?? ''} onChange={(event) => onChange(event.target.value)} className={inputClass(Boolean(message))} />;
    }

    return (
        <div className={wrapperClass}>
            <Label htmlFor={id} field={field} />
            {control}
            <Help text={field.help} />
            <FieldError id={errorId} message={message} />
        </div>
    );
}
