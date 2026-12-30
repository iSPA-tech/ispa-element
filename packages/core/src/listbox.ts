import { isImeKey } from './input-method.ts'

/**
 * The moving parts of a list of options (select, auto-complete, menu) without any DOM: which option is active,
 * how keys move it, type-ahead, and which rows of a long list to render.
 */
export type ListboxOptions = {
  /** Number of options right now. Read on every call, so the list may change. */
  count: () => number
  /** Enter on the active option. */
  onSelect(index: number): void
  /** A disabled option is skipped by the keys and cannot be active. */
  isDisabled?: (index: number) => boolean
  /** The text of an option, for type-ahead. */
  label?: (index: number) => string
  /** Most rows rendered at once when the list is virtualised. Default 40. */
  windowSize?: number
  /** Options moved by PageDown and PageUp. Default 10. */
  pageSize?: number
}

export type ListboxWindow = {
  /** First row to render. */
  start: number
  /** One past the last row to render. */
  end: number
  /** Height in px of the rows left out above. */
  before: number
  /** Height in px of the rows left out below. */
  after: number
}

export type ListboxController = {
  /** Index of the active option, or -1. */
  readonly active: number
  /** Make an option active. A disabled or missing one is ignored. -1 clears. */
  setActive(index: number): void
  /** Forget the active option and the typed text. */
  reset(): void
  /** ArrowDown, ArrowUp, Home, End, PageDown, PageUp and Enter. True when the key was used. */
  onKeydown(event: KeyboardEvent): boolean
  /** Go to the next option whose label starts with the text typed in the last half second. Returns the active index. */
  typeahead(char: string): number
  /** The rows to render around a scroll position, for rows of one height. */
  window(scrollTop: number, viewport: number, rowHeight: number): ListboxWindow
  /** The scroll position that brings the active option into view, or null when it already is. */
  scrollFor(scrollTop: number, viewport: number, rowHeight: number): number | null
  /** `fn` is called with the active index on every change. Returns the unsubscribe function. */
  subscribe(fn: (active: number) => void): () => void
}

const TYPEAHEAD_PAUSE = 500
// Lower case, without accents, and with đ as d: "da" finds "Đà Nẵng".
const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()

export function createListbox(options: ListboxOptions): ListboxController {
  let active = -1
  let typed = ''
  let typedAt = 0
  const subscribers = new Set<(active: number) => void>()
  const disabled = (index: number) => options.isDisabled?.(index) === true

  function setActive(index: number) {
    const count = options.count()
    const next = index < 0 ? -1 : index
    if (next >= count || (next >= 0 && disabled(next)) || next === active) return
    active = next
    for (const fn of subscribers) fn(active)
  }

  /** The nearest enabled option from `from` in a direction, wrapping once around; -1 when there is none. */
  function seek(from: number, direction: 1 | -1, wrap = true): number {
    const count = options.count()
    for (let step = 0, index = from; step < count; step++, index += direction) {
      if (index < 0 || index >= count) {
        if (!wrap) return -1
        index = (index + count) % count
      }
      if (!disabled(index)) return index
    }
    return -1
  }

  function onKeydown(event: KeyboardEvent): boolean {
    const count = options.count()
    if (count <= 0 || isImeKey(event)) return false
    const page = options.pageSize ?? 10
    let target: number
    switch (event.key) {
      case 'ArrowDown':
        target = seek(active < 0 ? 0 : active + 1, 1)
        break
      case 'ArrowUp':
        target = seek(active < 0 ? count - 1 : active - 1, -1)
        break
      case 'Home':
        target = seek(0, 1, false)
        break
      case 'End':
        target = seek(count - 1, -1, false)
        break
      case 'PageDown': {
        const from = Math.min(count - 1, Math.max(0, active) + page)
        target = seek(from, 1, false)
        if (target < 0) target = seek(from, -1, false)
        break
      }
      case 'PageUp': {
        const from = Math.max(0, active - page)
        target = seek(from, -1, false)
        if (target < 0) target = seek(from, 1, false)
        break
      }
      case 'Enter':
        // Used up here: left alone, the key would also submit the form around the field.
        if (active < 0) return false
        event.preventDefault()
        options.onSelect(active)
        return true
      default:
        return false
    }
    event.preventDefault()
    if (target >= 0) setActive(target)
    return true
  }

  function typeahead(char: string): number {
    const label = options.label
    if (!label) return active
    const now = Date.now()
    const fresh = now - typedAt > TYPEAHEAD_PAUSE
    typed = fresh ? char : typed + char
    typedAt = now
    const needle = fold(typed)
    const count = options.count()
    // A new search starts after the active option, so the same letter cycles; a longer text may stay where it is.
    const from = fresh ? active + 1 : Math.max(0, active)
    for (let step = 0; step < count; step++) {
      const index = (from + step) % count
      if (!disabled(index) && fold(label(index)).startsWith(needle)) {
        setActive(index)
        break
      }
    }
    return active
  }

  function window(scrollTop: number, viewport: number, rowHeight: number): ListboxWindow {
    const count = options.count()
    const size = Math.min(count, options.windowSize ?? 40)
    const visible = Math.ceil(viewport / rowHeight)
    const first = Math.floor(scrollTop / rowHeight)
    // The visible rows sit in the middle of the window, so a small scroll either way needs no new rows.
    const start = Math.max(0, Math.min(count - size, first - Math.floor((size - visible) / 2)))
    const end = start + size
    return { start, end, before: start * rowHeight, after: (count - end) * rowHeight }
  }

  function scrollFor(scrollTop: number, viewport: number, rowHeight: number): number | null {
    if (active < 0) return null
    const top = active * rowHeight
    if (top < scrollTop) return top
    if (top + rowHeight > scrollTop + viewport) return top + rowHeight - viewport
    return null
  }

  return {
    get active() {
      return active
    },
    setActive,
    reset() {
      typed = ''
      typedAt = 0
      setActive(-1)
    },
    onKeydown,
    typeahead,
    window,
    scrollFor,
    subscribe(fn) {
      subscribers.add(fn)
      return () => {
        subscribers.delete(fn)
      }
    },
  }
}
