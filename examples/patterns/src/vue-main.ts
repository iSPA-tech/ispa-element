import { createApp, h } from 'vue'
import { demo } from './demos'
import './setup'
import './vue.css'

const files = import.meta.glob('../../../agent-skills/shared/patterns/*/vue/*.vue', { eager: true, import: 'default' })
const { file, props, rows, note } = demo('vue')
const slots = rows && { default: () => h('table', { class: 'w-full text-sm' }, [h('tbody', rows.map((row) => h('tr', { class: 'border-b border-border' }, row.map((cell) => h('td', { class: 'py-2 pe-3' }, cell)))))]) }

const app = createApp({ render: () => h('div', { class: 'flex flex-col gap-4' }, [note && h('p', { class: 'text-sm text-ink-muted' }, note), ...props.map((each) => h(files[file] as any, each, slots))]) })
app.mount('#app')
// For the tests of what a pattern stops when it leaves the page.
Object.assign(window, { unmount: () => app.unmount() })
