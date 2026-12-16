export type ToggleButtonOptions = {
  /** Start pressed. */
  pressed?: boolean
  /** The number shown after the label; `null` or missing shows none. */
  count?: number | null
  /** Start in the busy state. */
  loading?: boolean
}

export type ToggleButtonState = { pressed?: boolean; count?: number | null; loading?: boolean }

/**
 * `x-data="ispaToggleButton({ pressed, count, loading })"` on the button of a `<x-ispa::toggle-button>`. `toggle()` flips
 * `pressed` at once and raises `ispa-toggle-button-change` (detail `{ pressed }`); it does nothing while `loading`.
 * `burst` is true for 400ms after a press that switched the button on (the markup binds `data-burst` to it). The page
 * owns the save and the count: it sends `ispa-toggle-button-set` to the button with `{ pressed?, count?, loading? }`
 * to confirm, revert or show the busy state.
 */
export function ispaToggleButton(options: ToggleButtonOptions = {}) {
  let timer: ReturnType<typeof setTimeout> | null = null
  // `$el` inside an event handler is the element that handled the event, so the button is kept from `init`.
  let root: HTMLElement | null = null
  let onSet: ((event: Event) => void) | null = null
  return {
    pressed: options.pressed === true,
    count: (options.count ?? null) as number | null,
    loading: options.loading === true,
    burst: false,
    init(this: { $el: HTMLElement; set: (state: ToggleButtonState) => void }) {
      root = this.$el
      onSet = (event) => this.set((event as CustomEvent<ToggleButtonState>).detail ?? {})
      root.addEventListener('ispa-toggle-button-set', onSet)
    },
    toggle() {
      if (this.loading) return
      this.pressed = !this.pressed
      if (timer) clearTimeout(timer)
      this.burst = this.pressed
      if (this.burst) timer = setTimeout(() => (this.burst = false), 400)
      root?.dispatchEvent(new CustomEvent('ispa-toggle-button-change', { detail: { pressed: this.pressed }, bubbles: true }))
    },
    set(state: ToggleButtonState) {
      if (typeof state.pressed === 'boolean') this.pressed = state.pressed
      if (state.count !== undefined) this.count = state.count
      if (typeof state.loading === 'boolean') this.loading = state.loading
    },
    destroy() {
      if (timer) clearTimeout(timer)
      if (root && onSet) root.removeEventListener('ispa-toggle-button-set', onSet)
    },
  }
}
