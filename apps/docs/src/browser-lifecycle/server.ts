// The markup of a page as a server writes it. Vite runs this in Node (apps/docs/vite.config.ts).
import { createElement } from 'react'
import { renderToString as renderReact } from 'react-dom/server'
import { render as renderSvelte } from 'svelte/server'
import { createSSRApp } from 'vue'
import { renderToString as renderVue } from 'vue/server-renderer'
import { IspaElement } from '@ispa-tech/element-vue'
import ReactControls from './controls.tsx'
import SvelteControls from './controls.svelte'
import VueControls from './controls.vue'

export const render: Record<string, () => string | Promise<string>> = {
  vue: () => renderVue(createSSRApp(VueControls, { drawn: false }).use(IspaElement)),
  react: () => renderReact(createElement(ReactControls)),
  svelte: () => renderSvelte(SvelteControls).body,
}
