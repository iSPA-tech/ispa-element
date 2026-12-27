import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

/**
 * Keeps a keyboard user's place in a list whose rows have an Edit button with `data-edit-id`.
 * `region` is the focusable element around the list and `rows` the shown rows.
 */
export function useRowFocus(region: RefObject<HTMLElement | null>, rows: unknown[]) {
  const editButtons = useCallback(() => Array.from(region.current?.querySelectorAll<HTMLElement>('[data-edit-id]') ?? []), [region])
  /** The position of the row last passed to `opened`. */
  const openedAt = useRef(0)
  /** What has the focus inside the list, and which row it was. React gives no moment before a redraw to ask. */
  const held = useRef<{ node: Element; at: number } | null>(null)
  /** The row now at this position (the next one, or the previous one at the end), else the list itself. */
  const focusPosition = useCallback(
    (index: number) => {
      const buttons = editButtons()
      ;(buttons[Math.min(index, buttons.length - 1)] ?? region.current)?.focus()
    },
    [editButtons, region],
  )

  useEffect(() => {
    const inside = (node: EventTarget | null): node is Element => node instanceof Element && Boolean(region.current?.contains(node))
    const focused = (event: Event) => {
      held.current = inside(event.target) ? { node: event.target, at: editButtons().indexOf(event.target as HTMLElement) } : null
    }
    // A press outside the list moves the person elsewhere, also where nothing takes the focus.
    const pressed = (event: Event) => {
      if (!inside(event.target)) held.current = null
    }
    document.addEventListener('focusin', focused)
    document.addEventListener('pointerdown', pressed)
    return () => {
      document.removeEventListener('focusin', focused)
      document.removeEventListener('pointerdown', pressed)
    }
  }, [editButtons, region])

  // After the list is redrawn: if the focused row went away, move to its neighbour.
  useLayoutEffect(() => {
    const last = held.current
    if (!last) return
    if (last.node.isConnected) {
      last.at = editButtons().indexOf(last.node as HTMLElement)
      return
    }
    held.current = null
    if (document.activeElement && document.activeElement !== document.body) return
    focusPosition(last.at < 0 ? openedAt.current : last.at)
  }, [rows, editButtons, focusPosition])

  return {
    /** Call it when a row is opened or acted on. */
    opened(id: string | number) {
      openedAt.current = Math.max(0, editButtons().findIndex((button) => button.dataset.editId === String(id)))
    },
    /** Focuses the Edit button of this row, or the one now in its place. */
    focusRow(id: string | number) {
      const button = editButtons().find((item) => item.dataset.editId === String(id))
      if (button) button.focus()
      else focusPosition(openedAt.current)
    },
  }
}
