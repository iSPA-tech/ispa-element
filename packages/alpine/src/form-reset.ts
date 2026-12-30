import type { Magics } from './types.ts'

/**
 * A reset of a form puts the native fields back, but not a value that Alpine holds, nor the hidden input that posts it. `back` runs after the
 * form around `root` was reset, when its native fields have their first values again; `before` when the reset starts, before any handler of
 * the page. A reset that the page prevents changes nothing.
 */
export function onFormReset(root: HTMLElement, back: () => void, before = () => {}): () => void {
  const onReset = (event: Event) => {
    if (event.target !== root.closest('form')) return
    before()
    setTimeout(() => event.defaultPrevented || back())
  }
  document.addEventListener('reset', onReset, true)
  return () => document.removeEventListener('reset', onReset, true)
}

const firsts = new WeakMap<HTMLElement, unknown>()
/** What `root` held when Alpine started on it for the first time: started again, it reads a markup that already has the changes. */
export function firstOf<Value>(root: HTMLElement, value: Value): Value {
  if (!firsts.has(root)) firsts.set(root, value)
  return firsts.get(root) as Value
}

/**
 * The data component `factory`, whose value stands in the property `key`: a reset gives it the value it started with, unless the page wrote
 * another one in its own `reset` handler. The browser has put the native field back to the markup, so `repaint` writes the value to it again
 * even when it is the one that was held. While `busy` says so, the value is being saved and stays.
 */
export function resettable<Args extends unknown[], Data extends { repaint: () => void; busy?: () => boolean }>(key: string, factory: (...args: Args) => Data): (...args: Args) => Data {
  return (...args) => {
    const data = factory(...args) as Data & { init?: () => void; destroy?: () => void }
    const { init, destroy } = data
    let stop = () => {}
    return Object.assign(data, {
      init(this: Magics & Record<string, unknown>) {
        init?.call(this)
        const copy = (value: unknown) => (Array.isArray(value) ? [...value] : value)
        let first = copy(this[key])
        // The value of the page (`x-model`) arrives after this.
        void this.$nextTick(() => void (first = copy(this[key])))
        let held = ''
        const now = () => JSON.stringify(this[key] ?? null)
        stop = onFormReset(
          this.$el,
          () => {
            if (now() === held && !data.busy?.call(this as unknown as Data)) this[key] = copy(first)
            data.repaint.call(this as unknown as Data)
          },
          () => (held = now()),
        )
      },
      destroy(this: unknown) {
        stop()
        destroy?.call(this as Data)
      },
    })
  }
}
