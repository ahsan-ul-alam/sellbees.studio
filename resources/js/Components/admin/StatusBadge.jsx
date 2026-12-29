const STATUS_STYLES = {
    new: 'bg-ember text-on-ember',
    contacted: 'bg-sky-400/15 text-sky-300',
    in_progress: 'bg-violet-400/15 text-violet-300',
    won: 'bg-emerald-400/15 text-emerald-300',
    closed: 'bg-bone/10 text-mist',
};

/**
 * Small coloured pill showing where an inquiry stands.
 */
export default function StatusBadge({ status, statuses }) {
    const label = statuses.find((option) => option.value === status)?.label ?? status;

    return <span className={`eyebrow rounded-full px-2 py-0.5 text-[9px] font-bold ${STATUS_STYLES[status] ?? STATUS_STYLES.closed}`}>{label}</span>;
}
