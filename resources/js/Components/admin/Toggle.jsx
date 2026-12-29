/**
 * Accessible on/off switch.
 */
export default function Toggle({ id, checked, onChange, label, disabled = false, className = '' }) {
    return (
        <button
            id={id}
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition disabled:cursor-wait disabled:opacity-60 ${
                checked ? 'border-ember bg-ember' : 'border-bone/20 bg-ash'
            } ${className}`}
        >
            <span className={`inline-block size-5 rounded-full shadow transition-transform duration-200 ${checked ? 'bg-ink' : 'bg-bone'} ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
    );
}
