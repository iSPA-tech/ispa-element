import { watchFloatOffset } from '@ispa-tech/element-core'

export type FloatButtonOptions = {
  /** Put the buttons behind one main button. Default false. */
  group?: boolean
  /** `end` (default) or `start`: the side of the bottom corner. */
  position?: 'end' | 'start'
}

/**
 * `x-data="ispaFloatButton({ group, position })"` on the root of a `<x-ispa::float-button>`, with the main button as
 * `[data-part="trigger"]` and the buttons in `[data-part="list"]`. `open` is the state of the group and `hidden` is
 * true while the group is closed (the markup binds `inert` to it). `toggle()` opens and closes, `choose(index, link)`
 * closes the group and, for a button, raises `ispa-float-button-select` (detail `{ index }`). Escape closes and returns
 * the focus to the main button, and so does a press outside. The script also keeps `--ispa-float-offset-<side>` on the
 * page's root element equal to the height of the stack, so `back-to-top` sits above it.
 */
export function ispaFloatButton(options: FloatButtonOptions = {}) {
  // `$el` inside an event handler is the element that handled the event, so the root is kept from `init`.
  let root: HTMLElement | null = null
  let stop: (() => void) | null = null
  let press: ((event: Event) => void) | null = null
  return {
    open: false,
    get hidden(): boolean {
      return options.group === true && !this.open
    },
    init(this: { $el: HTMLElement; close: (focus?: boolean) => void }) {
      root = this.$el
      stop = watchFloatOffset(root, options.position === 'start' ? 'start' : 'end')
      press = (event) => {
        if (!root?.contains(event.target as Node)) this.close()
      }
      document.addEventListener('pointerdown', press)
    },
    toggle() {
      this.open = !this.open
    },
    close(returnFocus = false) {
      if (!this.open) return
      this.open = false
      if (returnFocus) root?.querySelector<HTMLElement>('[data-part="trigger"]')?.focus()
    },
    choose(index: number, link: boolean) {
      if (!link) root?.dispatchEvent(new CustomEvent('ispa-float-button-select', { detail: { index }, bubbles: true }))
      if (options.group) this.close(true)
    },
    onKeydown(event: KeyboardEvent) {
      if (event.key === 'Escape' && this.open) {
        event.preventDefault()
        this.close(true)
      }
    },
    destroy() {
      stop?.()
      if (press) document.removeEventListener('pointerdown', press)
    },
  }
}
