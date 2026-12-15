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

/**
 * The reading line: the middle of the viewport, moving down to the bottom of it over the last half-screen of the page,
 * so that the last item of a timeline near the end of the page lights up too. A page that cannot scroll puts it at the bottom.
 */
function readingLine(): number {
  const middle = window.innerHeight / 2
  if (!(middle > 0)) return 0
  const remaining = document.documentElement.scrollHeight - window.innerHeight - window.scrollY
  return middle + middle * clamp01(1 - remaining / middle)
}

const round = (n: number) => String(Math.round(n * 1000) / 1000)

/**
 * Drive a timeline from the scroll: every child `li` of `root` gets `data-state="lit"` once its `[data-part="dot"]`
 * has passed the middle of the viewport (`idle` before that; over the last half-screen of the page the line moves down to
 * the bottom of the viewport, so the last item lights too), and its `[data-part="line-fill"]` gets the share of its
 * line already passed in `--fill`. Uses `observeScroll`, so it is throttled to one pass for each frame and runs once
 * at the start. The markup is lit and full without this; the cleanup puts it back to that.
 */
export function watchTimeline(root: HTMLElement): () => void {
  const items = () => Array.from(root.children).filter((el): el is HTMLElement => el instanceof HTMLElement && el.tagName === 'LI')
  const stop = observeScroll(() => {
    const list = items()
    const tops = list.map((item) => {
      const dot = item.querySelector<HTMLElement>('[data-part="dot"]')
      if (!dot) return Number.NaN
      const box = dot.getBoundingClientRect()
      return box.top + box.height / 2
    })
    const { lit, fill } = timelineProgress(tops, readingLine())
    list.forEach((item, i) => {
      item.dataset.state = lit[i] ? 'lit' : 'idle'
      item.querySelector<HTMLElement>('[data-part="line-fill"]')?.style.setProperty('--fill', round(fill[i]!))
    })
  }, root)
  return () => {
    stop()
    for (const item of items()) {
      item.dataset.state = 'lit'
      item.querySelector<HTMLElement>('[data-part="line-fill"]')?.style.removeProperty('--fill')
    }
  }
}
