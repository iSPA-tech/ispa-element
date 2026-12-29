import { nextTick, watch, type Ref } from 'vue'

/**
 * Keeps a keyboard user's place in a list whose rows have an Edit button with `data-edit-id`.
 * `region` is the focusable element around the list and `rows` the shown rows.
 */
export function useRowFocus(region: Ref<HTMLElement | undefined>, rows: Ref<unknown[]>) {
  const editButtons = () => Array.from(region.value?.querySelectorAll<HTMLElement>('[data-edit-id]') ?? [])
  const inside = () => Boolean(region.value?.contains(document.activeElement))
  /** The position of the row last passed to `opened`. */
  let openedAt = 0
  /** The row now at this position (the next one, or the previous one at the end), else the list itself. */
  function focusPosition(index: number) {
    const buttons = editButtons()
    ;(buttons[Math.min(index, buttons.length - 1)] ?? region.value)?.focus()
  }

  // Runs before the list is redrawn: if the focused row goes away, move to its neighbour.
  watch(rows, async () => {
    if (!inside()) return
    const focusedAt = editButtons().indexOf(document.activeElement as HTMLElement)
    await nextTick()
    if (!inside()) focusPosition(focusedAt < 0 ? openedAt : focusedAt)
  })

  return {
    /** Call it when a row is opened or acted on. */
    opened(id: string | number) {
      openedAt = Math.max(0, editButtons().findIndex((button) => button.dataset.editId === String(id)))
    },
    /** Focuses the Edit button of this row, or the one now in its place. */
    focusRow(id: string | number) {
      const button = editButtons().find((item) => item.dataset.editId === String(id))
      if (button) button.focus()
      else focusPosition(openedAt)
    },
  }
}
