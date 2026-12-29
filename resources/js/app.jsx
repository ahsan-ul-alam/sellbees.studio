import { createInertiaApp, router } from '@inertiajs/react';
import { MotionConfig } from 'framer-motion';
import { createRoot } from 'react-dom/client';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { themeColor } from '@/lib/theme';

/*
 * The admin panel keeps the original look; the public website uses the theme
 * from Admin → Appearance. app.blade.php sets the class on the first page.
 */
router.on('navigate', (event) => {
    document.documentElement.classList.toggle('admin-ui', event.detail.page.component.startsWith('Admin/'));
});

createInertiaApp({
    title: (title) => title,
    resolve: (name) => resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
    setup({ el, App, props }) {
        createRoot(el).render(
            <MotionConfig reducedMotion="user">
                <App {...props} />
            </MotionConfig>,
        );
    },
    progress: {
        color: themeColor('ember', '#ffc20e'),
        showSpinner: false,
    },
});
