// Pages for packages/gate/src/behaviour.spec.ts, not examples: /behaviour.html?page=vue
// `vue`, `react`, `html`, `html-build` (the built script), `alpine` and `svelte` are the same form in each adapter: a field, the submit buttons "Draft" and "Publish", and a press of
// "Publish" turns its loading on. The two buttons outside the form turn loading on and off without a press of a submit button.
import '../style.css'

const target = document.querySelector('main')!
// Through a glob, as TypeScript does not know the type of a Svelte file here.
const svelteFiles = import.meta.glob<{ default: import('svelte').Component }>('./*.svelte')
async function mountSvelte(file: string) {
  const { mount } = await import('svelte')
  mount((await svelteFiles[file]!()).default, { target })
}
const pages: Record<string, () => Promise<unknown>> = {
  async vue() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./form.vue')])
    createApp(page.default).mount(target)
  },
  async react() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./form.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  async 'react-modal'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./modal.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  async html() {
    await import('@ispa-tech/element-html')
    ;(await import('./form-html.ts')).default(target)
  },
  async 'html-build'() {
    // The file as it is published, run as a plain script. Through a glob, so that the other pages work without a build.
    const load = import.meta.glob<string>('../../../../packages/html/dist/element.iife.js', { query: '?raw', import: 'default' })
    const script = document.createElement('script')
    script.textContent = await Object.values(load)[0]!()
    document.head.append(script)
    ;(await import('./form-html.ts')).default(target)
  },
  alpine: () => import('./form-alpine.ts').then((page) => page.default(target)),
  async svelte() {
    await mountSvelte('./form.svelte')
    // A Svelte button brings the script that guards the form after it is on the page: the test waits for this mark.
    await customElements.whenDefined('ispa-tree')
    document.documentElement.dataset.ready = ''
  },
  'svelte-modal': () => mountSvelte('./modal.svelte'),
  // The same question in each adapter: a popconfirm around "Delete" in a form, with an OK that waits until the test answers it.
  async 'vue-popconfirm'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./popconfirm.vue')])
    createApp(page.default).mount(target)
  },
  // A form with a required name and a required email. `&lang=vi` uses the Vietnamese texts, `&native=off` adds `novalidate`.
  async 'vue-validation'() {
    const [{ createApp }, { IspaElement, textsOf }, page] = await Promise.all([import('vue'), import('@ispa-tech/element-vue'), import('./validation.vue')])
    const vietnamese = new URLSearchParams(location.search).get('lang') === 'vi'
    if (vietnamese) document.documentElement.lang = 'vi'
    const texts = vietnamese ? textsOf((await import('@ispa-tech/element-vue/locale/vi')).default) : undefined
    createApp(page.default).use(IspaElement, texts ? { locale: () => 'vi-VN', t: texts } : {}).mount(target)
  },
  // Buttons under fields whose message comes with the blur.
  async 'vue-blur-cancel'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./blur-cancel.vue')])
    createApp(page.default).mount(target)
  },
  'alpine-suggest': () => import('./suggest-alpine.ts').then((page) => page.default(target)),
  // A table that scrolls sideways, with a fixed column on each side.
  async 'vue-table-fixed'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./table-fixed.vue')])
    createApp(page.default).mount(target)
  },
  // A table that fits its box (`stack` and `fold`), in a box as wide as the test asks.
  async 'vue-table-fit'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./table-fit.vue')])
    createApp(page.default).mount(target)
  },
  async 'react-table-fit'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./table-fit.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  async 'react-form'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./react-form.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  // A picker with an old value, for text that it cannot accept. `&locale=vi-VN` is the locale of the plugin.
  async 'vue-typed-date'() {
    const [{ createApp }, { IspaElement }, page] = await Promise.all([import('vue'), import('@ispa-tech/element-vue'), import('./typed-date.vue')])
    const locale = new URLSearchParams(location.search).get('locale') ?? 'en-US'
    createApp(page.default).use(IspaElement, { locale: () => locale }).mount(target)
  },
  async 'react-popconfirm'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./popconfirm.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  async 'html-popconfirm'() {
    await import('@ispa-tech/element-html')
    ;(await import('./popconfirm-html.ts')).default(target)
  },
  async 'html-build-popconfirm'() {
    // The file as it is published, run as a plain script.
    const load = import.meta.glob<string>('../../../../packages/html/dist/element.iife.js', { query: '?raw', import: 'default' })
    const script = document.createElement('script')
    script.textContent = await Object.values(load)[0]!()
    document.head.append(script)
    ;(await import('./popconfirm-html.ts')).default(target)
  },
  'alpine-popconfirm': () => import('./popconfirm-alpine.ts').then((page) => page.default(target)),
  async 'svelte-popconfirm'() {
    await mountSvelte('./popconfirm.svelte')
    await customElements.whenDefined('ispa-popconfirm')
    document.documentElement.dataset.ready = ''
  },
  // A form whose page puts the errors of a 422 answer at the fields. `&summary` and `&open`: see the page.
  async 'vue-server-errors'() {
    const [{ createApp }, { IspaElement }, page] = await Promise.all([import('vue'), import('@ispa-tech/element-vue'), import('./server-errors.vue')])
    createApp(page.default).use(IspaElement).mount(target)
  },
  // A form with two panels in a KeepAlive.
  async 'vue-kept-panels'() {
    const [{ createApp }, { IspaElement }, page] = await Promise.all([import('vue'), import('@ispa-tech/element-vue'), import('./kept-panels.vue')])
    createApp(page.default).use(IspaElement).mount(target)
  },
  // A form whose required fields are in a closed panel and in a tab that is not shown.
  async 'vue-hidden-fields'() {
    const [{ createApp }, { IspaElement }, page] = await Promise.all([import('vue'), import('@ispa-tech/element-vue'), import('./hidden-fields.vue')])
    createApp(page.default).use(IspaElement).mount(target)
  },
  // A theme switch, for two tabs of one browser.
  async 'vue-theme'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./theme.vue')])
    createApp(page.default).mount(target)
  },
  async 'react-theme'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./theme.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  'alpine-theme': () => import('./theme-alpine.ts').then((page) => page.default(target)),
  // A form whose checks answer when the test says so, for a submit that overlaps other validations.
  async 'vue-overlap'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./overlap.vue')])
    createApp(page.default).mount(target)
  },
  // For packages/gate/src/stacked-modal.spec.ts: modal A opens modal B. `&order=ba` puts B first.
  async 'vue-stacked-modal'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./stacked-modal.vue')])
    createApp(page.default).mount(target)
  },
  async 'react-stacked-modal'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./stacked-modal.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  'svelte-stacked-modal': () => mountSvelte('./stacked-modal.svelte'),
  async 'html-stacked-modal'() {
    await import('@ispa-tech/element-html')
    ;(await import('./stacked-modal-html.ts')).default(target)
  },
  // For packages/gate/src/focus-return.spec.ts: dialogs opened from panels that close, and one that closes as its area starts to load.
  async 'vue-focus-return'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./focus-return.vue')])
    createApp(page.default).mount(target)
  },
  async 'react-focus-return'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./focus-return.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  'svelte-focus-return': () => mountSvelte('./focus-return.svelte'),
  async 'html-focus-return'() {
    await import('@ispa-tech/element-html')
    ;(await import('./focus-return-html.ts')).default(target)
  },
  // For packages/gate/src/dialog-stack.spec.ts: three dialogs on top of each other, and an action bar.
  async 'vue-dialog-stack'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./dialog-stack.vue')])
    createApp(page.default).mount(target)
  },
  async 'react-dialog-stack'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./dialog-stack.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  'svelte-dialog-stack': () => mountSvelte('./dialog-stack.svelte'),
  async 'html-dialog-stack'() {
    await import('@ispa-tech/element-html')
    ;(await import('./dialog-stack-html.ts')).default(target)
  },
  // A time range that refuses an end before the start, in a form that is really sent.
  async 'html-time-range'() {
    await import('@ispa-tech/element-html')
    ;(await import('./time-range-html.ts')).default(target)
  },
  async 'html-build-time-range'() {
    // The file as it is published, run as a plain script.
    const load = import.meta.glob<string>('../../../../packages/html/dist/element.iife.js', { query: '?raw', import: 'default' })
    const script = document.createElement('script')
    script.textContent = await Object.values(load)[0]!()
    document.head.append(script)
    ;(await import('./time-range-html.ts')).default(target)
  },
  'alpine-time-range': () => import('./time-range-alpine.ts').then((page) => page.default(target)),
  'svelte-time-range': () => mountSvelte('./time-range.svelte'),
  // Pickers with text and choices that are not the value yet, in a form that is really sent. The Alpine half is the Blade page.
  async 'react-picker-draft'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./picker-draft.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  'svelte-picker-draft': () => mountSvelte('./picker-draft.svelte'),
  async 'html-picker-draft'() {
    await import('@ispa-tech/element-html')
    ;(await import('./picker-draft-html.ts')).default(target)
  },
  // For packages/gate/src/server-search.spec.ts: a field whose options come from a server. `&kind` and `&signal`: see server-search.ts.
  async 'vue-server-search'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./server-search.vue')])
    createApp(page.default).mount(target)
  },
  async 'react-server-search'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./server-search.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  // For packages/gate/src/typed-tags.spec.ts: tags that are typed and not entered.
  async 'vue-typed-tags'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./typed-tags.vue')])
    createApp(page.default).mount(target)
  },
  // For packages/gate/src/select-many.spec.ts: a select with several values in every size.
  async 'vue-select-many'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./select-many.vue')])
    createApp(page.default).mount(target)
  },
  async 'react-select-many'() {
    const [{ createElement }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./select-many.tsx')])
    createRoot(target).render(createElement(page.default))
  },
  async 'html-select-many'() {
    await import('@ispa-tech/element-html')
    ;(await import('./select-many-html.ts')).default(target)
  },
  // For packages/gate/src/escape-order.spec.ts: panels, and a dialog that opens over them.
  async 'vue-escape-order'() {
    const [{ createApp }, page] = await Promise.all([import('vue'), import('./escape-order.vue')])
    createApp(page.default).mount(target)
  },
  async 'react-escape-order'() {
    const [{ createElement, StrictMode }, { createRoot }, page] = await Promise.all([import('react'), import('react-dom/client'), import('./escape-order.tsx')])
    createRoot(target).render(createElement(StrictMode, null, createElement(page.default)))
  },
  'svelte-escape-order': () => mountSvelte('./escape-order.svelte'),
  async 'html-escape-order'() {
    await import('@ispa-tech/element-html')
    ;(await import('./escape-order-html.ts')).default(target)
  },
}
await pages[new URLSearchParams(location.search).get('page') ?? '']?.()
