import { prefersReducedMotion } from './motion.ts'

/**
 * Report which heading is being read. The reading line is the top 30% of the window: the active heading is the last
 * one (in `ids` order) that is above the bottom of that band, the first one when none is, and `null` when `ids` is
 * empty. `onActive` runs only when the answer changes. Ids that are not on the page are skipped. Returns the cleanup.
 */
export function observeHeadings(ids: readonly string[], onActive: (id: string | null) => void, opts: { root?: Element | null } = {}): () => void {
  const present = ids.filter((id) => document.getElementById(id))
  if (!ids.length) {
    onActive(null)
    return () => {}
  }
  if (typeof IntersectionObserver === 'undefined' || !present.length) {
    onActive(ids[0] ?? null)
    return () => {}
  }
  const above = new Map<string, boolean>(present.map((id) => [id, false]))
  let reported: string | null | undefined

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).id
        if (!above.has(id)) continue
        // Inside the band, or already scrolled past the top of the window.
        above.set(id, entry.isIntersecting || entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0))
      }
      let active = present[0] ?? null
      for (const id of present) if (above.get(id)) active = id
      if (active !== reported) {
        reported = active
        onActive(active)
      }
    },
    { root: opts.root ?? null, rootMargin: '0px 0px -70% 0px', threshold: 0 },
  )
  for (const id of present) observer.observe(document.getElementById(id)!)
  return () => observer.disconnect()
}

/**
 * Go to the heading of a clicked link: scroll to it (at once under reduced motion), put its id in the address bar, and move
 * the focus to it as the browser's own link does, so the next Tab goes on inside the section. The router's
 * `history.state` is kept. Returns false when the heading is not on the page; the link is then left to the browser.
 */
export function goToHeading(event: Event, id: string): boolean {
  const target = document.getElementById(id)
  if (!target) return false
  event.preventDefault()
  target.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : 'smooth', block: 'start' })
  history.replaceState(history.state, '', `#${id}`)
  if (target.tabIndex < 0) target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
  return true
}

/** Space kept between a chip scrolled into view and the edge of its strip. */
const CHIP_GAP = 8

/**
 * Where a horizontal strip must scroll (`scrollLeft`) to show a chip fully, or `null` when it is shown already. A chip
 * that is cut off at one edge is brought in with a small gap; a chip wider than the strip shows its start. The chip's
 * `offsetLeft` is measured from the strip, so the strip must be its offset parent (`position: relative`).
 */
export function chipStripTarget(
  strip: { scrollLeft: number; clientWidth: number; scrollWidth: number },
  chip: { offsetLeft: number; offsetWidth: number },
): number | null {
  const left = chip.offsetLeft
  const right = left + chip.offsetWidth
  const end = strip.scrollLeft + strip.clientWidth
  if (left >= strip.scrollLeft && right <= end) return null
  const max = Math.max(0, strip.scrollWidth - strip.clientWidth)
  const wanted = left < strip.scrollLeft || chip.offsetWidth > strip.clientWidth - CHIP_GAP * 2 ? left - CHIP_GAP : right - strip.clientWidth + CHIP_GAP
  const target = Math.min(max, Math.max(0, wanted))
  return target === strip.scrollLeft ? null : target
}

/**
 * Bring a chip into view inside its strip only. Unlike `scrollIntoView`, this never scrolls the page, so a strip that is
 * not on screen is left alone.
 */
export function scrollChipIntoStrip(strip: HTMLElement, chip: HTMLElement, behavior: ScrollBehavior): void {
  const left = chipStripTarget(strip, chip)
  if (left !== null) strip.scrollTo({ left, behavior })
}

/**
 * Keep `data-more` on a horizontal strip: `left`, `right` or `both` for the sides that hide content, absent when all of
 * it shows. Call the returned `update` after the content changes; `stop` removes the listeners.
 */
export function watchStripFade(strip: HTMLElement): { update: () => void; stop: () => void } {
  const update = () => {
    const max = strip.scrollWidth - strip.clientWidth
    // In a right-to-left strip `scrollLeft` runs from -max to 0.
    const from = getComputedStyle(strip).direction === 'rtl' ? max + strip.scrollLeft : strip.scrollLeft
    const left = max > 1 && from > 1
    const right = max > 1 && max - from > 1
    if (left || right) strip.setAttribute('data-more', left && right ? 'both' : left ? 'left' : 'right')
    else strip.removeAttribute('data-more')
  }
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
  resize?.observe(strip)
  strip.addEventListener('scroll', update, { passive: true })
  update()
  return {
    update,
    stop: () => {
      resize?.disconnect()
      strip.removeEventListener('scroll', update)
    },
  }
}
