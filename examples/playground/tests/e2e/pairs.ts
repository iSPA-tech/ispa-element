// Draws the code of every case and its preview, and keeps the pairs that differ in `window.result`.
import { createElement, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { createApp, nextTick, type Component } from 'vue'

type Module = { default: unknown }
type Case = { framework: string; id: string; props: object }
const { default: cases } = Object.values(import.meta.glob<{ default: Record<string, Case> }>('../generated/cases.json', { eager: true }))[0]
const code = import.meta.glob<Module>('../generated/*.{vue,tsx}')
const previews = import.meta.glob<Module>('../../src/generated/{vue,react}/*.{vue,tsx}')

async function draw(framework: string, component: unknown, props: object) {
  const host = document.body.appendChild(document.createElement('div'))
  let close: () => void
  if (framework === 'vue') {
    const app = createApp(component as Component, props as Record<string, unknown>)
    app.mount(host)
    close = () => app.unmount()
  } else {
    const root = createRoot(host)
    flushSync(() => root.render(createElement(component as ComponentType, props)))
    close = () => root.unmount()
  }
  await nextTick()
  await new Promise(requestAnimationFrame)
  // The ids count up in the page; the text, the attributes and the classes have to be the same.
  const html = host.innerHTML.replace(/(id|for|aria-[a-z]+|name|style|commandfor|popovertarget)="[^"]*"/g, (all) => all.replace(/\d+/g, '0').replace(/_r_\w+_/g, '_r_0_'))
  close()
  host.remove()
  return html
}

const result = { compared: 0, different: [] as string[], empty: [] as string[] }
for (const [file, { framework, id, props }] of Object.entries(cases)) {
  const written = await draw(framework, (await code[`../generated/${file}`]()).default, {})
  const extension = framework === 'vue' ? 'vue' : 'tsx'
  const shown = await draw(framework, (await previews[`../../src/generated/${framework}/${id}.${extension}`]()).default, { p: props })
  result.compared++
  if (written !== shown) result.different.push(`${file}\n${written}\n${shown}`)
  if (!written) result.empty.push(file)
}
Object.assign(window, { result })
