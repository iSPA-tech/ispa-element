import { observeScroll, type ScrollState } from './scroll.ts'

export type HeaderState = 'top' | 'pinned' | 'hidden'

/**
 * The next state of a header that hides while the page scrolls down and shows again on the way up. `top` at the very
 * top; `pinned` before `offset` and while `locked` (focus inside it, or an open menu) or with `hide` off; otherwise
 * `hidden` when the last move was down and `pinned` when it was up. A move of zero keeps the previous state.
 */
export function stickyHeaderState(
  previous: HeaderState,
  scroll: Pick<ScrollState, 'y' | 'direction'>,
  opts: { hide: boolean; offset: number; locked: boolean },
): HeaderState {
  if (scroll.y <= 0) return 'top'
  if (!opts.hide || opts.locked || scroll.y <= opts.offset) return 'pinned'
  if (scroll.direction === 'down') return 'hidden'
  if (scroll.direction === 'up') return 'pinned'
  return previous === 'top' ? 'pinned' : previous
}

/**
 * Drive a sticky header: `onState` runs when the state changes. Focus moving into the header (a `focusin`) shows it at
 * once; it stays shown while focus is inside it or a `<details open>` or `[aria-expanded="true"]` control is inside
 * it. Returns the cleanup.
 */
export function watchStickyHeader(root: HTMLElement, opts: { hide: boolean; offset: number }, onState: (state: HeaderState) => void): () => void {
  let state: HeaderState | null = null
  let last: Pick<ScrollState, 'y' | 'direction'> = { y: window.scrollY, direction: 'none' }
  const locked = () => root.contains(document.activeElement) || !!root.querySelector('details[open], [aria-expanded="true"]')
  const apply = (next: HeaderState) => {
    if (next === state) return
    state = next
    onState(next)
  }
  const stopScroll = observeScroll((scroll) => {
    last = scroll
    apply(stickyHeaderState(state ?? 'top', scroll, { ...opts, locked: locked() }))
  })
  const onFocusIn = () => apply(stickyHeaderState(state ?? 'top', { y: last.y, direction: 'up' }, { ...opts, locked: true }))
  root.addEventListener('focusin', onFocusIn)
  return () => {
    stopScroll()
    root.removeEventListener('focusin', onFocusIn)
  }
}
