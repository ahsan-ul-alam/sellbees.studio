const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

/**
 * A short, readable date: the time for today, "Yesterday", otherwise the date.
 */
export function formatDate(isoString) {
    const date = new Date(isoString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
        return timeFormat.format(date);
    }

    if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
    }

    return dateFormat.format(date);
}

/**
 * Full date and time, for detail views.
 */
export function formatDateTime(isoString) {
    const date = new Date(isoString);

    return `${dateFormat.format(date)}, ${timeFormat.format(date)}`;
}
