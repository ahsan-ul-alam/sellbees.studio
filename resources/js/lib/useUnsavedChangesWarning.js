import { router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

export const UNSAVED_CHANGES_MESSAGE = 'You have unsaved changes. Leave this page and lose them?';

/**
 * Whether an Inertia visit takes the admin away from the current page:
 * any page load (links, the sidebar, "All projects"…) and signing out.
 * Saving, deleting and other actions the form triggers itself are let through,
 * as are background requests such as prefetching and partial reloads.
 */
function leavesPage(visit) {
    if (visit.prefetch || visit.async || (visit.only?.length ?? 0) > 0) {
        return false;
    }

    return visit.method === 'get' || visit.url?.pathname === '/admin/logout';
}

/**
 * Ask before leaving a page that has unsaved changes, whether by an in-app
 * link or by closing or reloading the tab. Browser back/forward cannot be
 * stopped by any website, so those are not covered.
 */
export default function useUnsavedChangesWarning(hasUnsavedChanges) {
    const hasUnsavedChangesRef = useRef(hasUnsavedChanges);

    useEffect(() => {
        hasUnsavedChangesRef.current = hasUnsavedChanges;
    }, [hasUnsavedChanges]);

    useEffect(() => {
        const warnBeforeUnload = (event) => {
            if (hasUnsavedChangesRef.current) {
                event.preventDefault();
                event.returnValue = '';
            }
        };

        const removeBeforeListener = router.on('before', (event) => {
            if (!hasUnsavedChangesRef.current || !leavesPage(event.detail.visit)) {
                return;
            }

            if (!window.confirm(UNSAVED_CHANGES_MESSAGE)) {
                event.preventDefault();

                return false;
            }

            hasUnsavedChangesRef.current = false;
        });

        window.addEventListener('beforeunload', warnBeforeUnload);

        return () => {
            removeBeforeListener();
            window.removeEventListener('beforeunload', warnBeforeUnload);
        };
    }, []);
}
