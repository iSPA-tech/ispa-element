// Pages for packages/gate/src/behaviour.spec.ts, not examples: /behaviour.html?page=vue
// `vue`, `react`, `html` and `alpine` are the same form in each adapter: a field, the submit buttons "Draft" and "Publish", and a press of
// "Publish" turns its loading on. The two buttons outside the form turn loading on and off without a press of a submit button.
import '../style.css'

const target = document.querySelector('main')!
const pages: Record<string, () => Promise<unknown>> = {
  async vue() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./form.vue')])
    createApp(page.default).mount(target)
  },
  async react() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./form.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  html: () => import('./form-html.ts').then((page) => page.default(target)),
  alpine: () => import('./form-alpine.ts').then((page) => page.default(target)),
  async 'svelte-modal'() {
    const { mount } = await import('svelte')
    // Through a glob, as TypeScript does not know the type of a Svelte file here.
    const load = import.meta.glob<{ default: import('svelte').Component }>('./modal.svelte')['./modal.svelte']!
    mount((await load()).default, { target })
  },
}
await pages[new URLSearchParams(location.search).get('page') ?? '']?.()
