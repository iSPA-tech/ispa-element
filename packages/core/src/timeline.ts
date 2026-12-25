import { observeScroll } from './scroll.ts'

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0)

/**
 * Where a reading line has got to along a column of dots. `dotTops` are the vertical positions of the dots from the
 * top to the bottom, `line` the position of the line in the same space. A dot is lit once the line has reached it;
 * `fill[i]` is how much of the segment that runs from dot `i` down to dot `i + 1` the line has covered (0..1; the last
 * dot has no segment, so its entry is 1 once it is lit). Never returns NaN: a position that is not a number lights nothing.
 */
export function timelineProgress(dotTops: readonly number[], line: number): { lit: boolean[]; fill: number[] } {
  const lit = dotTops.map((top) => line >= top)
  const fill = dotTops.map((top, i) => {
    if (!lit[i]) return 0
    const next = dotTops[i + 1]
    if (next === undefined || !(next > top)) return 1
    return clamp01((line - top) / (next - top))
  })
  return { lit, fill }
}

/** The nearest element around `el` that scrolls its content up and down, or null when the page does. */
function scrollPanel(el: Element): Element | null {
  for (let up = el.parentElement; up && up !== document.body && up !== document.documentElement; up = up.parentElement) {
    if (up.scrollHeight > up.clientHeight && /^(auto|scroll|overlay)$/.test(getComputedStyle(up).overflowY)) return up
  }
  return null
}

/**
 * The reading line: the middle of the viewport, moving down to the bottom of it over the last half-screen of the page,
 * so that the last item of a timeline near the end of the page lights up too. A page that cannot scroll puts it at the
 * bottom. Inside a panel that scrolls, the visible part of the panel takes the place of the viewport.
 */
function readingLine(root: Element): number {
  const panel = scrollPanel(root)
  const box = panel?.getBoundingClientRect()
  const top = box ? Math.max(0, box.top) : 0
  const half = ((box ? Math.min(window.innerHeight, box.bottom) : window.innerHeight) - top) / 2
  if (!(half > 0)) return top
  const remaining = panel
    ? panel.scrollHeight - panel.clientHeight - panel.scrollTop
    : document.documentElement.scrollHeight - window.innerHeight - window.scrollY
  return top + half + half * clamp01(1 - remaining / half)
}

// The plain HTML has the class names of the compiled CSS only.
const DOT = '[data-part="dot"], .ispa-timeline-item__dot'
const FILL = '[data-part="line-fill"], .ispa-timeline-item__line-fill'
const round = (n: number) => String(Math.round(n * 1000) / 1000)

/**
 * Drive a timeline from the scroll: every child `li` of `root` gets `data-state="lit"` once its `[data-part="dot"]`
 * has passed the middle of the viewport (`idle` before that; over the last half-screen of the page the line moves down to
 * the bottom of the viewport, so the last item lights too), and its `[data-part="line-fill"]` gets the share of its
 * line already passed in `--fill`. Uses `observeScroll`, so it is throttled to one pass for each frame and runs once
 * at the start; it also runs when items are added or removed and when the layout around the list changes its height.
 * The markup is lit and full without this; the cleanup puts it back to that.
 */
export function watchTimeline(root: HTMLElement): () => void {
  const items = () => Array.from(root.children).filter((el): el is HTMLElement => el instanceof HTMLElement && el.tagName === 'LI')
  const pass = () => {
    const list = items()
    const tops = list.map((item) => {
      const dot = item.querySelector<HTMLElement>(DOT)
      if (!dot) return Number.NaN
      const box = dot.getBoundingClientRect()
      return box.top + box.height / 2
    })
    const { lit, fill } = timelineProgress(tops, readingLine(root))
    list.forEach((item, i) => {
      item.dataset.state = lit[i] ? 'lit' : 'idle'
      item.querySelector<HTMLElement>(FILL)?.style.setProperty('--fill', round(fill[i]!))
    })
  }
  const stop = observeScroll(pass, root)
  const added = new MutationObserver(pass)
  added.observe(root, { childList: true })
  // Content above the list (an image that loads, a panel that opens) moves the dots without a scroll.
  const resized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(pass)
  for (const el of [root, root.parentElement, document.body]) if (el) resized?.observe(el)
  return () => {
    stop()
    added.disconnect()
    resized?.disconnect()
    for (const item of items()) {
      item.dataset.state = 'lit'
      item.querySelector<HTMLElement>(FILL)?.style.removeProperty('--fill')
    }
  }
}
