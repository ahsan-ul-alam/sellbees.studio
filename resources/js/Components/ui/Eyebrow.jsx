/**
 * Small red-dot label that sits above section headlines.
 */
export default function Eyebrow({ children, className = '' }) {
    return (
        <p className={`eyebrow inline-flex items-center gap-2.5 rounded-full border border-ember/30 bg-oxblood/40 px-3.5 py-1.5 text-bone/80 ${className}`}>
            <span className="size-1.5 rounded-full bg-ember shadow-[0_0_10px_2px_var(--glow-ember)]" aria-hidden="true" />
            {children}
        </p>
    );
}
