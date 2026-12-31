/** What a click event of a browser and of React have in common. */
export type LinkClick = {
  target: EventTarget | null
  defaultPrevented: boolean
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
  preventDefault: () => void
}

/**
 * A click handler for an element around a page with a router. The links that components draw from an `href` (a breadcrumb, a tile, a button) are
 * plain `<a href>`, which load the page again. This hands a plain click on such a link to `navigate`, with the path, the query and the hash without `base`.
 * It leaves everything else to the browser: a click for a new tab, a link with `target` or `download`, another site, an address outside `base`,
 * a place on the same page, and a link whose click somebody has handled already, as a link of the router does.
 */
export function routeLinks(navigate: (to: string) => unknown, { base = '/' }: { base?: string } = {}): (event: LinkClick) => void {
  const folder = base.replace(/\/+$/, '')
  return (event) => {
    const link = (event.target as Element | null)?.closest?.('a')
    if (!link?.hasAttribute('href') || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if ((link.target && link.target !== '_self') || link.hasAttribute('download') || link.origin !== location.origin) return
    if (link.pathname !== folder && !link.pathname.startsWith(`${folder}/`)) return
    // `#` alone is the top of this page, and has an empty `hash`.
    if (link.getAttribute('href')!.startsWith('#')) return
    if (link.hash && link.pathname === location.pathname && link.search === location.search) return
    event.preventDefault()
    void navigate((link.pathname.slice(folder.length) || '/') + link.search + link.hash)
  }
}
