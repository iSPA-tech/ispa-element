// The React examples, with the same URL switches as the Vue ones: /react.html?example=<id>/<name>&theme=…&motion=…&look=…&dir=…
// `hostile=1` shows the example on a page without Tailwind and without a reset, under the base styles of a host theme.
import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'

const params = new URLSearchParams(location.search)
const root = document.documentElement
root.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light'
root.dataset.motion = params.get('motion') === 'expressive' ? 'expressive' : 'calm'
if (params.get('look') === 'expressive') root.dataset.look = 'expressive'
root.dir = params.get('dir') === 'rtl' ? 'rtl' : 'ltr'

if (params.get('hostile') === '1') await import('./hostile.css')
else await import('./style.css')

const loaders = import.meta.glob<{ default: ComponentType }>('./react/*/*.tsx')
const load = loaders[`./react/${params.get('example')}.tsx`]
const Example = load ? (await load()).default : null

function Index() {
  return (
    <nav className="p-6" aria-label="Examples">
      <h1 className="text-lg font-semibold">React examples</h1>
      <ul className="mt-3 space-y-1">
        {Object.keys(loaders).map((file) => {
          const name = file.replace('./react/', '').replace('.tsx', '')
          return (
            <li key={name}>
              <a className="text-primary-ink underline" href={`/react.html?example=${name}`}>{name}</a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <main data-example-root className="min-h-screen bg-bg text-ink">{Example ? <Example /> : <Index />}</main>
  </StrictMode>,
)
