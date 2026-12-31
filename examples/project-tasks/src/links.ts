import { useCallback, type MouseEvent } from 'react'
import { useNavigate } from 'react-router'

/** The folder the application is served from, with a slash at its end: `vite build --base=/showcase/tasks/`. */
const BASE = import.meta.env.BASE_URL

/** The address of a screen for a component that takes an `href`. */
export const href = (path: string) => BASE + path.slice(1)

/**
 * The links that the library draws (tiles, breadcrumb) are plain `<a href>`: it knows no router. One handler around the screens
 * hands a plain click on such a link to the router; a click that opens another tab stays with the browser. The links of the
 * router have handled their click by then.
 */
export function useFollowLinks() {
  const navigate = useNavigate()
  return useCallback(
    (event: MouseEvent) => {
      const link = (event.target as Element).closest('a')
      if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      if (link.target || link.origin !== location.origin || !link.pathname.startsWith(BASE)) return
      event.preventDefault()
      void navigate(link.pathname.slice(BASE.length - 1) + link.search)
    },
    [navigate],
  )
}
