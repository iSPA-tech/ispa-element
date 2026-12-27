import { startTransition, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { UrlSource } from '../src/blocks/url-source'

/**
 * The query of a list, kept through React Router: `useUrlQuery({ ..., source: useReactRouterSource() })`.
 * Call it in the element of the route. The source stays the same object for the life of the component.
 */
export function useReactRouterSource(): UrlSource {
  const location = useLocation()
  const navigate = useNavigate()
  const now = useRef({ location, navigate })
  /** The router shows a new location later than it is asked. Until then the search string that was asked for counts. */
  const asked = useRef<{ search: string }>(undefined)
  const [arrived, setArrived] = useState<{ search: string }>()
  const listeners = useRef(new Set<() => void>())

  useLayoutEffect(() => {
    now.current = { location, navigate }
    // Also after a refusal: the query then goes back to what the address says.
    if (arrived && arrived === asked.current) asked.current = undefined
    listeners.current.forEach((changed) => changed())
  }, [location, navigate, arrived])

  const [source] = useState<UrlSource>(() => {
    const read = () => asked.current?.search ?? now.current.location.search
    return {
      read,
      write(search, how) {
        if (how === 'replace' && search === read()) return
        const mine = (asked.current = { search })
        const { pathname, hash } = now.current.location
        // A transition, as the router uses for the location, so the two are shown together or the location first.
        const done = () => startTransition(() => setArrived(mine))
        const going = now.current.navigate({ pathname, search, hash }, { replace: how === 'replace' })
        // Only a data router gives a promise.
        if (going) going.then(done, done)
        else done()
      },
      subscribe(changed) {
        listeners.current.add(changed)
        return () => void listeners.current.delete(changed)
      },
    }
  })
  return source
}
