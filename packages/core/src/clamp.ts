/**
 * True when the text of a line-clamped box is cut off: its content is taller than the box. One pixel of rounding is
 * ignored. Measure while the clamp is on; a box without the clamp always fits.
 */
export function isClamped(el: HTMLElement): boolean {
  return el.scrollHeight - el.clientHeight > 1
}

/**
 * Tell `onChange` whether a line-clamped box cuts its text off: once at the start, then whenever the box changes size
 * (a resize of the window or a longer text) and when the web fonts have loaded, because a font changes where the lines
 * break. The observer reports only a change. `check()` measures again on demand and always reports, for example after the clamp is put back.
 * Without `ResizeObserver` it measures at the start and on `check()` only.
 */
export function watchClamp(el: HTMLElement, onChange: (clamped: boolean) => void): { check: () => void; stop: () => void } {
  let last: boolean | null = null
  let done = false
  const measure = (force: boolean) => {
    if (done) return
    const now = isClamped(el)
    if (now === last && !force) return
    last = now
    onChange(now)
  }
  const auto = () => measure(false)
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(auto)
  observer?.observe(el)
  auto()
  void document.fonts?.ready.then(auto)
  return {
    check: () => measure(true),
    stop: () => {
      done = true
      observer?.disconnect()
    },
  }
}
