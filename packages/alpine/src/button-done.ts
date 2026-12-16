export type ButtonDoneOptions = {
  /** The classes of the colour look, which the done look replaces. */
  look?: string
  /** The classes of the success look. */
  doneLook?: string
  /** Milliseconds `show()` keeps it on; 0 leaves it on until `clear()`. */
  doneFor?: number
}

const names = (classes: string | undefined) => (classes ?? '').split(/\s+/).filter(Boolean)

/**
 * `x-data="ispaButtonDone({ look, doneLook, doneFor })"` on a `<x-ispa::button>` that has `done` or `done-for`. The
 * server writes the idle (or done) state; `done` follows it. `show()` turns the button done (the check icon, the
 * success look, `data-state="done"` and the hidden "Done" text, all bound by the markup) and with `doneFor` clears
 * it again after that long; `clear()` turns it off. Each change raises `ispa-button-done` with `{ done }`.
 */
export function ispaButtonDone(options: ButtonDoneOptions = {}) {
  let timer: ReturnType<typeof setTimeout> | null = null
  const stop = () => {
    if (timer !== null) clearTimeout(timer)
    timer = null
  }
  return {
    done: false,
    init(this: { $el: HTMLElement; $watch: (key: string, cb: (value: boolean) => void) => void; done: boolean }) {
      const el = this.$el
      this.done = el.dataset.state === 'done'
      // The look is swapped by hand: both strings are class lists of the same properties, so only one may be on.
      this.$watch('done', (value) => {
        el.classList.remove(...names(value ? options.look : options.doneLook))
        el.classList.add(...names(value ? options.doneLook : options.look))
        if (value) el.dataset.state = 'done'
        else delete el.dataset.state
        el.dispatchEvent(new CustomEvent('ispa-button-done', { bubbles: true, detail: { done: value } }))
      })
    },
    show(this: { done: boolean }) {
      stop()
      this.done = true
      const wait = options.doneFor ?? 0
      if (wait > 0) timer = setTimeout(() => (this.done = false), wait)
    },
    clear(this: { done: boolean }) {
      stop()
      this.done = false
    },
    destroy: stop,
  }
}
