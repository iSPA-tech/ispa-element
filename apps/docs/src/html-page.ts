// The plain HTML examples, with the same URL switches as the Vue ones: /html.html?example=<id>/<name>&theme=…&motion=…&look=…&dir=…
// `hostile=1` shows the example on a page without Tailwind and without a reset, under the base styles of a host theme.
import '@ispa-tech/element-html'

const params = new URLSearchParams(location.search)
const root = document.documentElement
root.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light'
root.dataset.motion = params.get('motion') === 'expressive' ? 'expressive' : 'calm'
if (params.get('look') === 'expressive') root.dataset.look = 'expressive'
root.dir = params.get('dir') === 'rtl' ? 'rtl' : 'ltr'

if (params.get('hostile') === '1') await import('./hostile.css')
else await import('./style.css')
// After the page's own styles, as on a site that adds the stylesheet to its theme.
await import('@ispa-tech/element-html/element.css')

const main = document.querySelector('main')!
const loaders = import.meta.glob<string>('./html/*/*.html', { query: '?raw', import: 'default' })
const load = loaders[`./html/${params.get('example')}.html`]
if (load) {
  // As a whole, so that the scripts of the example run as they do on a page.
  main.append(document.createRange().createContextualFragment(await load()))
} else {
  main.innerHTML = `<nav class="p-6" aria-label="Examples"><h1 class="text-lg font-semibold">Plain HTML examples</h1><ul class="mt-3 space-y-1">${Object.keys(loaders)
    .map((file) => file.replace('./html/', '').replace('.html', ''))
    .map((name) => `<li><a class="text-primary-ink underline" href="/html.html?example=${name}">${name}</a></li>`)
    .join('')}</ul></nav>`
}
