import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/vue3';
import { IspaElement } from '@ispa-tech/element-vue';

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#F53003',
    },
    withApp(app) {
        app.use(IspaElement, { locale: () => 'en-US' });
    },
});

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}
