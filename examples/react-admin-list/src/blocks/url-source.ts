/**
 * Where the query of a list lives. The default is the address of the browser. An app with a router gives a source
 * that goes through the router, so the list itself does not depend on one.
 */
export type UrlSource = {
  /** The search string, `''` or `?q=a&page=2`. After `write` it is the new one, also while a router is still on its way there. */
  read(): string
  /** Puts another search string in the address and keeps the path and the hash. `push` adds a history entry. */
  write(search: string, how: 'push' | 'replace'): void
  /** Calls `changed` when the address may have changed, for example by Back. Returns the undo. */
  subscribe(changed: () => void): () => void
}

/** The History API. Without a window (on a server) the query is empty and nothing is written. */
export const historySource: UrlSource = {
  read: () => (typeof window === 'undefined' ? '' : location.search),
  write(search, how) {
    if (typeof window === 'undefined') return
    const address = `${location.pathname}${search}${location.hash}`
    if (how === 'push') history.pushState(null, '', address)
    else history.replaceState(history.state, '', address)
  },
  subscribe(changed) {
    if (typeof window === 'undefined') return () => {}
    window.addEventListener('popstate', changed)
    return () => window.removeEventListener('popstate', changed)
  },
}
