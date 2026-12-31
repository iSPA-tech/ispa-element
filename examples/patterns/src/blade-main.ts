import IspaAlpine from '@ispa-tech/element-alpine'
// @ts-expect-error a plain script without types
import adminShell from '../../../agent-skills/shared/patterns/responsive-admin-page/blade/admin-shell.js'
import './blade.css'

if (new URLSearchParams(location.search).has('dark')) document.documentElement.classList.add('dark')

// The built pages are served under a strict Content-Security-Policy, which forbids the `eval` of the standard Alpine build.
// The CSP build reads less: a page whose expressions it cannot read stays what the server rendered.
// @ts-expect-error alpinejs ships no types
const { default: Alpine } = import.meta.env.PROD ? await import('@alpinejs/csp') : await import('alpinejs')

// A static page has no server to send a form to.
if (import.meta.env.PROD)
  document.addEventListener('submit', (event) => {
    event.preventDefault()
    let note = document.getElementById('no-server')
    if (!note) {
      note = document.createElement('p')
      note.id = 'no-server'
      note.setAttribute('role', 'status')
      note.className = 'fixed inset-x-4 bottom-4 rounded-md border border-border bg-surface p-3 text-sm text-ink shadow-lg'
      document.body.append(note)
    }
    note.textContent = 'This preview has no server: the form was not sent.'
  })

if (import.meta.env.PROD && document.documentElement.hasAttribute('data-static')) {
  const note = document.createElement('p')
  note.className = 'mb-4 rounded-md border border-border bg-surface p-3 text-sm text-ink'
  note.textContent = 'Static preview: the server-rendered page without its behaviour. Copy the source to use it.'
  document.querySelector('main')?.prepend(note)
} else {
  Alpine.plugin(IspaAlpine)
  Alpine.data('adminShell', adminShell)
  Alpine.start()
}
