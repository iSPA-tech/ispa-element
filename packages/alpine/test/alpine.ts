import Alpine from 'alpinejs'
import { vi } from 'vitest'
import IspaAlpine from '../src/index.ts'

let started = false

/** Let Alpine's mutation observer, its effect queue, `$nextTick` callbacks and `x-show` (a frame later) run. */
export const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 40))

/** Put markup on the page and wait until Alpine has initialised it. Remove the returned host to destroy it. */
export async function mount(html: string): Promise<HTMLElement> {
  if (!started) {
    Alpine.plugin(IspaAlpine)
    Alpine.start()
    started = true
  }
  const host = document.createElement('div')
  host.innerHTML = html
  document.body.append(host)
  await flush()
  return host
}

type Entry = Partial<IntersectionObserverEntry>

/** A controllable IntersectionObserver: the test decides when entries arrive. */
export type ObserverStub = { fire: (entries: Entry[]) => void; observed: Element[]; disconnect: () => void }

export function stubIntersectionObserver(): ObserverStub {
  const state = { fire: (_entries: Entry[]) => {}, observed: [] as Element[], disconnect: vi.fn() }
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: Entry[]) => void) {
        state.fire = cb
      }
      observe(el: Element) {
        state.observed.push(el)
      }
      disconnect = state.disconnect
    },
  )
  return state
}

export const reducedMotion = () =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), media: query }))

/** Give every element matching `selector` a place on the page; jsdom's own rectangles are all zero. */
export function placeAll(top: number) {
  const original = Element.prototype.getBoundingClientRect
  Element.prototype.getBoundingClientRect = function () {
    return { top, bottom: top + 100, left: 0, right: 300, width: 300, height: 100, x: 0, y: top, toJSON: () => ({}) }
  }
  return () => {
    Element.prototype.getBoundingClientRect = original
  }
}
