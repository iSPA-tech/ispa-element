// Pages for packages/gate/src/data-integrity.spec.ts, not examples: /data-integrity.html?page=vue-fields. The name is the adapter and the case; the
// file is `<case>.vue`, `<case>.tsx`, `<case>.svelte` or `<case>-html.ts`. The Blade and Astro pages are rendered, with `record.ts` as a script.
import '../style.css'
import { SENT } from './record.ts'

const target = document.querySelector('main')!
const query = new URLSearchParams(location.search)
const [adapter, name] = (query.get('page') ?? '').split(/-(.*)/) as [string, string]
const locale = query.get('locale') ?? 'en-US'

const vue = import.meta.glob<{ default: import('vue').Component }>('./*.vue')
const react = import.meta.glob<{ default: import('react').ComponentType }>('./*.tsx')
const svelte = import.meta.glob<{ default: import('svelte').Component }>('./*.svelte')
const html = import.meta.glob<{ default: (target: HTMLElement, sent: string) => void }>('./*-html.ts')

const mount: Record<string, () => Promise<unknown>> = {
  async vue() {
    const [{ createApp }, { IspaElement }, page] = await Promise.all([import('vue'), import('@ispa-tech/element-vue'), vue[`./${name}.vue`]!()])
    createApp(page.default).use(IspaElement, { locale: () => locale }).mount(target)
  },
  async react() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), react[`./${name}.tsx`]!()])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  async svelte() {
    const [{ mount }, page] = await Promise.all([import('svelte'), svelte[`./${name}.svelte`]!()])
    mount(page.default, { target })
    // The script of the tags comes after the component is on the page.
    await customElements.whenDefined('ispa-tree')
  },
  async html() {
    await import('@ispa-tech/element-html')
    ;(await html[`./${name}-html.ts`]!()).default(target, SENT)
  },
}
await mount[adapter]?.()
document.documentElement.dataset.ready = ''
