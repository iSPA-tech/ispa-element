import { canNativeShare, nativeShare, placeShareMenu, rovingKeys } from '@ispa-tech/element-core'

export type ShareButtonOptions = {
  /** The page to share. */
  url: string
  /** The text that goes with the link. */
  title?: string
  /** Open the share sheet of the device where the browser has one. Default true. */
  native?: boolean
}

/**
 * `x-data="ispaShareButton({ url, title, native })"` on the `<details>` root of a `<x-ispa::share-button>`, which holds
 * a `<summary>` and a `[data-part="menu"]` with links and buttons. With the Web Share API the press on the summary opens
 * the share sheet instead of the menu (a closed sheet is silent, a refused one opens the menu). The root closes the menu
 * on Escape (the focus returns to the summary), on a press outside, when the focus leaves by Tab, and after a link; the
 * arrow keys, Home and End move between the items.
 */
export function ispaShareButton(options: ShareButtonOptions) {
  // `$el` inside an event handler is the element that handled the event, so the root is kept from `init`.
  let root: HTMLDetailsElement | null = null
  let press: ((event: Event) => void) | null = null
  const onToggle = () => root && placeShareMenu(root)
  const items = () => [...(root?.querySelectorAll<HTMLElement>('[data-part="menu"] a[href], [data-part="menu"] button') ?? [])]
  const trigger = () => root?.querySelector<HTMLElement>('summary') ?? null
  const sheet = () => options.native !== false && canNativeShare()
  const close = (returnFocus = false) => {
    if (!root?.open) return
    root.open = false
    if (returnFocus) trigger()?.focus()
  }
  return {
    init(this: { $el: HTMLDetailsElement }) {
      root = this.$el
      press = (event) => {
        if (root?.open && !root.contains(event.target as Node)) close()
      }
      document.addEventListener('pointerdown', press)
      root.addEventListener('toggle', onToggle)
    },
    async onTrigger(event: MouseEvent) {
      if (!sheet()) return
      event.preventDefault()
      if ((await nativeShare(options.url, options.title ?? '')) === 'failed' && root) root.open = true
    },
    onKeydown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || !root) return
      if (event.key === 'Escape' && root.open) {
        event.preventDefault()
        event.stopPropagation()
        close(true)
        return
      }
      if (event.target === trigger() && event.key === 'ArrowDown' && !sheet()) {
        event.preventDefault()
        root.open = true
        // The browser shows the menu after this event, so the first item is focused a frame later.
        requestAnimationFrame(() => items()[0]?.focus())
        return
      }
      const list = items()
      const at = list.indexOf(event.target as HTMLElement)
      if (at < 0) return
      const next = rovingKeys(event, at, list.length)
      if (next === null) return
      event.preventDefault()
      list[next]?.focus()
    },
    onFocusout(event: FocusEvent) {
      const next = event.relatedTarget as Node | null
      if (next && !root?.contains(next)) close()
    },
    afterLink() {
      setTimeout(() => close(true))
    },
    destroy() {
      if (press) document.removeEventListener('pointerdown', press)
      root?.removeEventListener('toggle', onToggle)
    },
  }
}
