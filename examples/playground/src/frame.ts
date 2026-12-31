// What the three pages have in common: they read the state from their own address, and then from the page that frames them.
import { propsOf, read, type Framework, type State } from './definitions'

const center = 'grid min-h-dvh place-content-center gap-2 p-6'
const places = {
  center,
  dialog: center,
  top: 'mx-auto grid w-full max-w-80 content-start gap-2 p-6',
  fill: 'mx-auto w-full max-w-2xl p-6',
}

/** Calls `show` with every new state. The values are checked against the definitions in both ways in. */
export function start(framework: Framework, show: (state: State, props: Record<string, unknown>) => void) {
  const app = document.getElementById('app')!
  const update = (query: URLSearchParams) => {
    const state = { ...read(query), framework }
    document.documentElement.classList.toggle('dark', state.theme === 'dark')
    app.className = places[state.component.place]
    show(state, propsOf(state.component, framework, state.values))
  }
  addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== parent || typeof event.data?.playground !== 'string') return
    update(new URLSearchParams(event.data.playground))
  })
  // Nothing is sent from here: the forms of the examples have no server.
  addEventListener('submit', (event) => event.preventDefault())
  update(new URLSearchParams(location.search))
}

/** A mode with several values, or a year in place of a day, starts again with an empty control. */
export const keyOfPreview = ({ component, values }: State) => [component.id, values.mode, values.picker].join('|')
