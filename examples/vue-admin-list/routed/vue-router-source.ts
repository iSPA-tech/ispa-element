import type { LocationQueryRaw, Router } from 'vue-router'
import type { UrlSource } from '../src/blocks/url-source'

function toQuery(search: string) {
  const params = new URLSearchParams(search)
  const query: LocationQueryRaw = {}
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key)
    query[key] = values.length > 1 ? values : values[0]
  }
  return query
}

/**
 * The query of a list, kept through Vue Router: `useUrlQuery({ ..., source: vueRouterSource(useRouter()) })`.
 * Call it in the component of the route. It follows that route only, so leaving for another screen loads nothing.
 */
export function vueRouterSource(router: Router): UrlSource {
  const route = () => router.currentRoute.value
  const screen = route().matched.at(-1)
  const here = () => route().matched.at(-1) === screen
  const listeners = new Set<() => void>()
  const tell = () => here() && listeners.forEach((changed) => changed())
  // The router arrives later than it is asked. Until then the search string that was asked for counts.
  let asked: { search: string } | undefined

  function read() {
    if (asked) return asked.search
    const [, search = ''] = /\?([^#]*)/.exec(route().fullPath) ?? []
    const text = new URLSearchParams(search).toString()
    return text && `?${text}`
  }

  return {
    read,
    write(search, how) {
      if (!here() || (how === 'replace' && search === read())) return
      const mine = (asked = { search })
      const { path, hash } = route()
      // Also after a refusal: the query then goes back to what the address says. Errors reach `router.onError`.
      const done = () => {
        if (asked !== mine) return
        asked = undefined
        tell()
      }
      router[how]({ path, query: toQuery(search), hash }).then(done, done)
    },
    subscribe(changed) {
      listeners.add(changed)
      const stop = router.afterEach(tell)
      return () => {
        listeners.delete(changed)
        stop()
      }
    },
  }
}
