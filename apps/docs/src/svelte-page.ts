// The Svelte examples, with the same URL switches as the Vue ones: /svelte.html?example=<id>/<name>&theme=…&motion=…&look=…&dir=…
// `hostile=1` shows the example on a page without Tailwind and without a reset, under the base styles of a host theme.
import { mount, type Component } from 'svelte'

const params = new URLSearchParams(location.search)
const root = document.documentElement
root.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light'
root.dataset.motion = params.get('motion') === 'expressive' ? 'expressive' : 'calm'
if (params.get('look') === 'expressive') root.dataset.look = 'expressive'
root.dir = params.get('dir') === 'rtl' ? 'rtl' : 'ltr'

if (params.get('hostile') === '1') await import('./hostile.css')
else await import('./style.css')

const main = document.querySelector('main')!
const loaders = import.meta.glob<{ default: Component }>('./svelte/*/*.svelte')
const load = loaders[`./svelte/${params.get('example')}.svelte`]
if (load) {
  mount((await load()).default, { target: main })
} else {
  main.innerHTML = `<nav class="p-6" aria-label="Examples"><h1 class="text-lg font-semibold">Svelte examples</h1><ul class="mt-3 space-y-1">${Object.keys(loaders)
    .map((file) => file.replace('./svelte/', '').replace('.svelte', ''))
    .map((name) => `<li><a class="text-primary-ink underline" href="/svelte.html?example=${name}">${name}</a></li>`)
    .join('')}</ul></nav>`
}
