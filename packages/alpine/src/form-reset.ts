import { isTouched, onRestored } from '@ispa-tech/element-core'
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
 *
 * A browser that opens the page again, or a person who is faster than the scripts, puts a value into the native field and nothing tells of it.
 * `read` takes that value over. After Back a page that holds the value itself (`x-model`) keeps its own, and a control without `read` starts with the
 * value of the markup: `repaint` writes it, so what is shown is what is sent. Neither happens for a field that has the markup's value, and nothing is
 * written to one that the person is in while Alpine starts. The value for a reset stays the one of the markup. `fields` is false for a control that the browser puts nothing into, because its inputs are made or written by the script: a repaint would drop a text that is refused.
 */
export function resettable<Args extends unknown[], Data extends { repaint: () => void; read?: () => void; busy?: () => boolean }>(key: string, factory: (...args: Args) => Data, fields = true): (...args: Args) => Data {
  return (...args) => {
    const data = factory(...args) as Data & { init?: () => void; destroy?: () => void }
    const { init, destroy } = data
    let stops: Array<() => void> = []
    return Object.assign(data, {
      init(this: Magics & Record<string, unknown>) {
        init?.call(this)
        const copy = (value: unknown) => (Array.isArray(value) ? [...value] : value)
        let first = copy(this[key])
        const root = this.$el
        const reads = () => data.read && !('_x_model' in root)
        const restored = () => {
          if (!data.busy?.call(this as unknown as Data)) (reads() ? data.read! : data.repaint).call(this as unknown as Data)
        }
        const restores = fields ? onRestored(root, restored) : null
        // What the page writes is no change of the browser: the control has it by now, for its own watcher runs first.
        if (restores) this.$watch(key, restores.note)
        // The value of the page (`x-model`) arrives after this.
        void this.$nextTick(() => {
          first = copy(this[key])
          if (!restores || !root.isConnected) return
          const field = root.querySelector<HTMLInputElement>('input:not([type="hidden"])')
          if (reads()) {
            if (field && isTouched(field)) restored()
          } else if (!field || field !== document.activeElement) {
            // Only what the browser wrote before the scripts is left to do here.
            onRestored(root, restored, true)()
          }
        })
        let held = ''
        const now = () => JSON.stringify(this[key] ?? null)
        const stopReset = onFormReset(
          root,
          () => {
            if (now() === held && !data.busy?.call(this as unknown as Data)) this[key] = copy(first)
            data.repaint.call(this as unknown as Data)
          },
          () => (held = now()),
        )
        stops = restores ? [stopReset, restores] : [stopReset]
      },
      destroy(this: unknown) {
        for (const stop of stops) stop()
        destroy?.call(this as Data)
      },
    })
  }
}
