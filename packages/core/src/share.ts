export type ShareTarget = 'facebook' | 'x' | 'linkedin' | 'email'

const BUILDERS: Record<ShareTarget, (u: string, t: string) => string> = {
  facebook: (u) => `https://www.facebook.com/sharer/sharer.php?u=${u}`,
  x: (u, t) => `https://x.com/intent/post?url=${u}&text=${t}`,
  linkedin: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
  email: (u, t) => `mailto:?subject=${t}&body=${u}`,
}

/**
 * The share link of each service for `url` and `title`, in the order of `ids`. Plain links to the services' public
 * share addresses: no script of theirs is loaded. The url and the title are percent-encoded, so neither can add a
 * parameter of its own. An id this does not know, and a repeated id, are skipped.
 */
export function shareTargets(url: string, title: string, ids: readonly ShareTarget[]): Array<{ id: ShareTarget; href: string }> {
  const u = encodeURIComponent(url)
  const t = encodeURIComponent(title)
  const seen = new Set<ShareTarget>()
  const list: Array<{ id: ShareTarget; href: string }> = []
  for (const id of ids) {
    if (!(id in BUILDERS) || seen.has(id)) continue
    seen.add(id)
    list.push({ id, href: BUILDERS[id](u, t) })
  }
  return list
}

/**
 * Keep the open menu of a share button on the screen: it starts at the start edge of the button, and `data-side="end"` on
 * `root` puts it at the end edge when it would run past the side of the window.
 */
export function placeShareMenu(root: HTMLDetailsElement): void {
  delete root.dataset.side
  const box = root.open ? root.querySelector('[data-part="menu"]')?.getBoundingClientRect() : undefined
  if (box && (box.left < 0 || box.right > window.innerWidth)) root.dataset.side = 'end'
}

/** True when the browser has the Web Share API on a secure page (phones, Safari, Chrome on Windows and Android). */
export function canNativeShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function' && window.isSecureContext !== false
}

/**
 * Open the system share sheet. `cancelled` when the visitor closed it (an `AbortError`, not a problem), `failed` when
 * the browser refused or has no share sheet, so the caller can show its own menu instead.
 */
export async function nativeShare(url: string, title: string): Promise<'shared' | 'cancelled' | 'failed'> {
  try {
    await navigator.share({ url, title })
    return 'shared'
  } catch (error) {
    return (error as { name?: string } | null)?.name === 'AbortError' ? 'cancelled' : 'failed'
  }
}
