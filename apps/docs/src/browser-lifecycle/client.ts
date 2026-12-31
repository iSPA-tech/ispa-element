// What each page for packages/gate/src/browser-lifecycle.spec.ts loads. The entries (`vue.ts`, `react.ts`, `svelte.ts`) take over the markup of the
// server, or draw the page themselves with `?client`. They import all they need at once, as a built site does: they run before Chromium puts the fields back.
import '../style.css'
import '../data-integrity/record.ts'
import '../data-integrity/styles.ts'

export const target = document.querySelector('main')!
/** Nothing came from the server. */
export const fresh = !target.firstElementChild
export const ready = (): void => void (document.documentElement.dataset.ready = '')
