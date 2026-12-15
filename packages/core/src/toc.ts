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
