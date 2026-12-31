import type { Magics } from './types.ts'

/**
 * `x-data="ispaTable"` on the root of a server-drawn `<x-ispa::table>`. The server writes every state; this adds what
 * needs the browser. Row checkboxes (`[data-part="row-select"]`) post as they are, with no script. The header's
 * `[data-part="select-all"]` checks or clears every enabled row and shows the mixed state (`indeterminate` and
 * `aria-checked="mixed"`) when only some are checked; `aria-selected` of each row follows its box. A `[data-part="tree-expand"]`
 * button folds the rows under it (`data-parent` links a row to its parent's key) and an `[data-part="expand"]` button
 * shows the row named by its `aria-controls`. Clicks and changes are handled on the root, so rows added later work too.
 * It measures the fixed columns, so that a control that gets the focus is scrolled clear of them.
 */
export function ispaTable() {
  let root: HTMLElement | null = null
  let stop: (() => void) | null = null

  // A table inside a cell or an expanded row is its own component: this one leaves its parts alone.
  const mine = (el: Element) => el.closest('[x-data^="ispaTable"]') === root
  const all = <T extends HTMLElement>(selector: string) => Array.from(root?.querySelectorAll<T>(selector) ?? []).filter(mine)
  const rows = () => all('tr[data-row-key]')
  const allBoxes = () => all<HTMLInputElement>('[data-part="row-select"]')
  const boxes = () => allBoxes().filter((box) => !box.disabled)
  const header = () => all<HTMLInputElement>('[data-part="select-all"]')[0] ?? null
  const plus = (button: HTMLElement, open: boolean) => button.querySelector('[data-part="plus"]')?.classList.toggle('hidden', open)

  /** Show a tree row only while every ancestor is expanded. */
  function layout() {
    const byKey = new Map(rows().map((row) => [row.dataset.rowKey!, row]))
    const open = (row: HTMLElement | undefined): boolean => {
      if (!row) return true
      const parent = row.dataset.parent === undefined ? undefined : byKey.get(row.dataset.parent)
      if (!parent) return true
      return parent.querySelector('[data-part="tree-expand"]')?.getAttribute('aria-expanded') === 'true' && open(parent)
    }
    for (const row of byKey.values()) if (row.dataset.parent !== undefined) row.hidden = !open(row)
  }

  /** Bring the header box and the rows' `aria-selected` in step with the row boxes. */
  function sync() {
    const list = boxes()
    const checked = list.filter((box) => box.checked).length
    const all = list.length > 0 && checked === list.length
    const some = checked > 0 && !all
    const head = header()
    if (head) {
      head.checked = all
      head.indeterminate = some
      if (some) head.setAttribute('aria-checked', 'mixed')
      else head.removeAttribute('aria-checked')
    }
    for (const box of allBoxes()) {
      box.closest('tr')?.setAttribute('aria-selected', box.checked ? 'true' : 'false')
    }
  }

  /** What the fixed columns cover on each side: columns are wider than they were asked to be when the table has room left. */
  function measure() {
    const box = all('[data-part="scroll"]')[0]
    for (const side of ['left', 'right']) {
      const width = all(`th[data-fixed="${side}"]`).reduce((sum, cell) => sum + cell.offsetWidth, 0)
      if (width) box?.style.setProperty(`--i-table-fixed-${side}`, `${width}px`)
    }
  }

  function flip(button: HTMLElement) {
    const open = button.getAttribute('aria-expanded') !== 'true'
    button.setAttribute('aria-expanded', open ? 'true' : 'false')
    plus(button, open)
    const panel = button.getAttribute('aria-controls')
    if (panel) document.getElementById(panel)?.toggleAttribute('hidden', !open)
    layout()
  }

  return {
    init(this: Magics) {
      root = this.$el
      const onClick = (event: Event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>('[data-part="tree-expand"], [data-part="expand"]')
        if (button && mine(button)) flip(button)
      }
      const onChange = (event: Event) => {
        const target = event.target as HTMLElement
        if (target === header()) {
          const on = header()!.checked
          for (const box of boxes()) box.checked = on
        } else if (!target.matches('[data-part="row-select"]') || !mine(target)) return
        sync()
      }
      root.addEventListener('click', onClick)
      root.addEventListener('change', onChange)
      let observer: ResizeObserver | undefined
      const table = root.querySelector('table')
      if (table && typeof ResizeObserver !== 'undefined' && all('th[data-fixed]').length) {
        observer = new ResizeObserver(measure)
        observer.observe(table)
      }
      stop = () => {
        observer?.disconnect()
        root?.removeEventListener('click', onClick)
        root?.removeEventListener('change', onChange)
      }
      sync()
    },

    destroy() {
      stop?.()
      stop = null
      root = null
    },
  }
}
