/**
 * Reordering a list from the keyboard and with a pointer. Framework-free: the Vue adapter and the Alpine plugin share the
 * pure parts (`moveItem`, `sortableKeys`, `pointerTarget`, `slideOffset`) and the pointer controller (`startPointerSort`).
 */

/** A copy of `list` with the item at `from` moved to `to`. Both indexes are clamped to the list. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  if (next.length === 0) return next
  const last = next.length - 1
  const a = Math.min(Math.max(from, 0), last)
  const b = Math.min(Math.max(to, 0), last)
  if (a === b) return next
  const [item] = next.splice(a, 1)
  next.splice(b, 0, item as T)
  return next
}

/**
 * The keyboard state of a list. While nothing is held, `index` is the item the handle belongs to. While an item is held,
 * `from` is the place it was picked up from and `index` the place it is at now.
 */
export type SortableState = { held: boolean; from: number; index: number }

/** What to announce after a step. */
export type SortableNote = 'picked' | 'moved' | 'dropped' | 'cancelled'

export type SortableStep = {
  state: SortableState
  /** The announcement to make, or null for a key that changes nothing. */
  note: SortableNote | null
  /** False when the key is not for the list (let the browser handle it, for example Tab). */
  handled: boolean
  /** Set on a drop that changed the order: the only moment the page is told. */
  commit: { from: number; to: number } | null
}

export const sortableIdle = (index = 0): SortableState => ({ held: false, from: index, index })

const isPress = (key: string) => key === ' ' || key === 'Spacebar' || key === 'Enter'

/**
 * The reducer for a key pressed on a handle. `at` is the place of the item the handle belongs to; it is only read
 * while nothing is held. Space or Enter picks up, and drops when held. The arrows, Home and End move the held item.
 * Escape puts it back. Tab drops first and is left to the browser (`handled` false).
 * The key `'Click'` is a handle activated with no movement (a tap, a screen reader, voice control): it picks up, and
 * while an item is held it moves that item to the pressed handle's place and drops it.
 */
export function sortableKeys(state: SortableState, key: string, total: number, at: number = state.index): SortableStep {
  const idle = (index: number): SortableState => sortableIdle(index)
  const none = (handled: boolean): SortableStep => ({ state, note: null, handled, commit: null })
  if (total <= 0) return none(false)
  const clamp = (n: number) => Math.min(Math.max(n, 0), total - 1)
  if (state.held && key === 'Click') {
    const index = clamp(at)
    return { state: idle(index), note: 'dropped', handled: true, commit: index === state.from ? null : { from: state.from, to: index } }
  }
  if (!state.held) {
    if (!isPress(key) && key !== 'Click') return none(false)
    const index = clamp(at)
    return { state: { held: true, from: index, index }, note: 'picked', handled: true, commit: null }
  }
  const drop = (handled: boolean): SortableStep => ({
    state: idle(state.index),
    note: 'dropped',
    handled,
    commit: state.index === state.from ? null : { from: state.from, to: state.index },
  })
  if (isPress(key)) return drop(true)
  if (key === 'Tab') return drop(false)
  if (key === 'Escape') return { state: idle(state.from), note: 'cancelled', handled: true, commit: null }
  const target = key === 'ArrowUp' ? state.index - 1 : key === 'ArrowDown' ? state.index + 1 : key === 'Home' ? 0 : key === 'End' ? total - 1 : null
  if (target === null) return none(false)
  // At an edge the place does not change, but the position is announced again.
  return { state: { ...state, index: clamp(target) }, note: 'moved', handled: true, commit: null }
}

/**
 * Where a dragged item would land: the number of the other items whose middle is above the middle of the dragged one.
 * `mids` are the middles of every item as they were when the drag started.
 */
export function pointerTarget(from: number, center: number, mids: readonly number[]): number {
  let target = 0
  mids.forEach((mid, i) => {
    if (i !== from && mid < center) target++
  })
  return target
}

/** How far the item at `i` slides to make room: one `size` up when the dragged item passes it downwards, one down when it passes it upwards. */
export function slideOffset(i: number, from: number, to: number, size: number): number {
  if (i === from) return 0
  if (from < to && i > from && i <= to) return -size
  if (from > to && i >= to && i < from) return size
  return 0
}

export type PointerSortOptions = {
  list: HTMLElement
  /** The item being dragged: a direct child of `list`. */
  item: HTMLElement
  handle: HTMLElement
  event: PointerEvent
  /**
   * Called once when the drag ends. `null` when it was cancelled or nothing moved. `press` is true for a release without
   * movement: a plain press, which the handle's `click` answers.
   */
  onEnd: (result: { from: number; to: number } | null, press: boolean) => void
}

/**
 * Drag one item with a pointer. The handle captures the pointer, the item follows it through `translate`, the others
 * slide aside, and the drop happens on `pointerup`. Nothing is reordered here: `onEnd` reports where the item landed and
 * the caller moves the data or the element. Near the top or bottom edge of what scrolls the list, that box scrolls. Returns a function that cancels the drag, or null
 * when the press is not a drag start (a secondary mouse button).
 */
export function startPointerSort(options: PointerSortOptions): (() => void) | null {
  const { list, item, handle, event } = options
  if (event.pointerType === 'mouse' && event.button !== 0) return null
  const items = [...list.children].filter((el): el is HTMLElement => el instanceof HTMLElement)
  const from = items.indexOf(item)
  if (from < 0) return null
  const rects = items.map((el) => el.getBoundingClientRect())
  const mids = rects.map((r) => r.top + r.height / 2)
  const gap = Number.parseFloat(getComputedStyle(list).rowGap) || 0
  const size = rects[from]!.height + gap
  const startY = event.clientY
  let to = from
  let done = false
  let moved = false
  try {
    handle.setPointerCapture(event.pointerId)
  } catch {
    // No capture (an old browser, a synthetic event): the document listeners below still see the moves.
  }
  item.dataset.dragging = 'true'

  // The box that scrolls the list: the nearest scrolling ancestor, else the page.
  let scroller: Element | null = list.parentElement
  while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement
  const page = document.scrollingElement ?? document.documentElement
  if (scroller === document.body || scroller === page) scroller = null
  const box = scroller ?? page
  const startScroll = box.scrollTop
  let pointerY = startY
  let frame = 0
  const follow = () => apply(pointerY - startY + box.scrollTop - startScroll)
  const autoScroll = () => {
    const rect = scroller?.getBoundingClientRect()
    const top = Math.max(rect?.top ?? 0, 0)
    const bottom = Math.min(rect?.bottom ?? window.innerHeight, window.innerHeight)
    const over = pointerY < top + 48 ? pointerY - (top + 48) : pointerY > bottom - 48 ? pointerY - (bottom - 48) : 0
    const before = box.scrollTop
    if (moved && over) box.scrollTop = before + Math.sign(over) * Math.min(Math.ceil(Math.abs(over) / 4), 12)
    if (box.scrollTop !== startScroll) follow()
    frame = requestAnimationFrame(autoScroll)
  }

  const apply = (dy: number) => {
    item.style.translate = `0 ${dy}px`
    to = pointerTarget(from, mids[from]! + dy, mids)
    items.forEach((el, i) => {
      if (i === from) return
      const offset = slideOffset(i, from, to, size)
      el.style.translate = offset ? `0 ${offset}px` : ''
    })
  }
  const move = (e: PointerEvent) => {
    if (e.pointerId !== event.pointerId) return
    if (Math.abs(e.clientY - startY) > 4) moved = true
    pointerY = e.clientY
    follow()
  }
  const finish = (commit: boolean) => {
    if (done) return
    done = true
    cancelAnimationFrame(frame)
    handle.removeEventListener('pointercancel', cancel)
    handle.removeEventListener('lostpointercapture', cancel)
    document.removeEventListener('pointermove', move)
    document.removeEventListener('pointerup', up)
    document.removeEventListener('keydown', key, true)
    try {
      handle.releasePointerCapture(event.pointerId)
    } catch {
      // Already released.
    }
    delete item.dataset.dragging
    // The items are in their new places once the caller has reordered them, so they must not glide back from the offset.
    for (const el of items) {
      el.style.transition = 'none'
      el.style.translate = ''
    }
    requestAnimationFrame(() => {
      for (const el of items) el.style.transition = ''
    })
    options.onEnd(commit && to !== from ? { from, to } : null, commit && !moved)
  }
  const up = (e: PointerEvent) => {
    if (e.pointerId === event.pointerId) finish(true)
  }
  const cancel = () => finish(false)
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    finish(false)
  }
  handle.addEventListener('pointercancel', cancel)
  handle.addEventListener('lostpointercapture', cancel)
  // With capture the events come from the handle and bubble here; without it they come from whatever is under the pointer.
  document.addEventListener('pointermove', move)
  document.addEventListener('pointerup', up)
  document.addEventListener('keydown', key, true)
  frame = requestAnimationFrame(autoScroll)
  return cancel
}
