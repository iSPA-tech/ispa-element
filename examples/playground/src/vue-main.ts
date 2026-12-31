import { createApp, defineAsyncComponent, h, shallowRef, type Component } from 'vue'
import { keyOfPreview, start } from './frame'
import './vue.css'

const files = import.meta.glob<Component>('./generated/vue/*.vue', { import: 'default' })
const previews = Object.fromEntries(Object.entries(files).map(([file, load]) => [file.match(/([^/]+)\.vue$/)![1], defineAsyncComponent(load)]))

const shown = shallowRef<{ id: string; key: string; props: Record<string, unknown> }>()
start('vue', (state, props) => (shown.value = { id: state.component.id, key: keyOfPreview(state), props }))

createApp({ render: () => h(previews[shown.value!.id], { key: shown.value!.key, p: shown.value!.props }) }).mount('#app')
