import { createListbox } from '@ispa-tech/element-core'
import type { Magics } from './types.ts'

export type MenuOptions = {
  /** A click chooses the item (`aria-current`, a `menu-select` event). Not inside a dropdown panel. */
  selectable?: boolean
  selectedKeys?: string[]
}

/**
 * `x-data="ispaMenu({ selectable, selectedKeys })"` on a `<ul role="menu">` of `[role="menuitem"]` items with a
 * `data-key`. Mirrors `i-menu`: ArrowUp, ArrowDown, Home, End and type-ahead move the focus and skip disabled items
 * (`aria-disabled="true"`), Enter and Space click the focused item. A click on an item dispatches `menu-click` (detail
 * `{ key, keyPath, domEvent }`) and, in a standalone selectable menu, marks it with `aria-current` and dispatches
 * `menu-select` (detail `{ key, keyPath, domEvent, selectedKeys }`). The events are not called `click` and `select`:
 * those names already belong to the browser and would be taken for a click on an enclosing element. Bind the chosen
 * keys with `x-modelable="selectedKeys"`.
 */
export function ispaMenu(options: MenuOptions = {}) {
  let stop: (() => void) | null = null
  let menu: HTMLElement | null = null
  const items = () => Array.from(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])

  return {
    selectedKeys: options.selectedKeys ?? ([] as string[]),

    init(this: Magics & { selectedKeys: string[]; mark(keys: string[]): void }) {
      menu = this.$el
      const element = menu
      // Inside a dropdown the panel and the trigger hold the focus order: the menu itself is not a tab stop.
      const inPanel = !!element.parentElement?.closest('[data-part="panel"]')
      if (inPanel) element.tabIndex = -1
      const selectable = options.selectable !== false && !inPanel

      const itemOf = (target: EventTarget | null) => (target as Element | null)?.closest<HTMLElement>('[role="menuitem"]') ?? null
      const disabled = (index: number) => items()[index]?.getAttribute('aria-disabled') === 'true'
      const listbox = createListbox({
        count: () => items().length,
        isDisabled: disabled,
        label: (index) => items()[index]?.textContent?.trim() ?? '',
        // Enter clicks the focused item, so the item's own link or listener runs as well.
        onSelect: (index) => items()[index]?.click(),
      })
      const unsubscribe = listbox.subscribe((index) => items()[index]?.focus())

      const onFocusin = (event: FocusEvent) => {
        const el = itemOf(event.target)
        if (!el) return
        const index = items().indexOf(el)
        if (index >= 0 && index !== listbox.active) listbox.setActive(index)
      }
      const onKeydown = (event: KeyboardEvent) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return
        if (event.key === ' ') {
          if (listbox.active >= 0) {
            event.preventDefault()
            listbox.onKeydown(new KeyboardEvent('keydown', { key: 'Enter' }))
          }
          return
        }
        // Enter is used up here. Left alone, its key press would reach the trigger the focus returns to (a dropdown
        // closes on the choice) and click it open again.
        if (event.key === 'Enter') event.preventDefault()
        if (listbox.onKeydown(event)) return
        if (event.key.length === 1) listbox.typeahead(event.key)
      }
      const onClick = (event: MouseEvent) => {
        const el = itemOf(event.target)
        if (!el || el.getAttribute('aria-disabled') === 'true') return
        const key = el.dataset.key ?? ''
        const detail = { key, keyPath: [key], domEvent: event }
        this.$dispatch('menu-click', detail)
        if (selectable) {
          this.selectedKeys = [key]
          this.$dispatch('menu-select', { ...detail, selectedKeys: [key] })
        }
      }

      this.mark = (keys: string[]) => {
        for (const el of items()) {
          if (keys.includes(el.dataset.key ?? '')) el.setAttribute('aria-current', 'true')
          else el.removeAttribute('aria-current')
        }
      }
      this.$watch('selectedKeys', (keys) => this.mark(keys as string[]))
      if (selectable && this.selectedKeys.length) this.mark(this.selectedKeys)

      element.addEventListener('keydown', onKeydown)
      element.addEventListener('focusin', onFocusin)
      element.addEventListener('click', onClick)
      stop = () => {
        unsubscribe()
        element.removeEventListener('keydown', onKeydown)
        element.removeEventListener('focusin', onFocusin)
        element.removeEventListener('click', onClick)
      }
    },

    mark(_keys: string[]) {},

    destroy() {
      stop?.()
    },
  }
}
