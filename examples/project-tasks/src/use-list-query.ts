import { useEffect, useMemo, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router'

/**
 * The filters and the page of a list live in the address, so a reload, a link, Back and Forward keep them.
 * A value equal to its default is left out of the address. A changed filter goes back to page 1.
 * `allowed` lists the values of a filter: another one in the address counts as the default. Both are constants.
 */
export function useListQuery<K extends string>(defaults: Record<K, string>, allowed: Partial<Record<K, readonly string[]>> = {}) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const search = params.toString()

  const query = useMemo(() => {
    const out = {} as Record<K, string>
    for (const name in defaults) {
      const value = params.get(name)
      out[name] = value !== null && (allowed[name]?.includes(value) ?? true) ? value : defaults[name]
    }
    return { ...out, page: Math.max(1, Math.floor(Number(params.get('page'))) || 1) }
  }, [search])

  // Two changes can come before the router has drawn the first one: the second starts from what the first asked for.
  const latest = useRef(query)
  useEffect(() => void (latest.current = query), [query])

  function apply(change: Partial<Record<K, string> & { page: number }>, how: 'push' | 'replace' = 'push') {
    latest.current = { ...latest.current, page: 1, ...change }
    void navigate({ search: address(latest.current) }, { replace: how === 'replace' })
  }
  function address(values: Record<string, unknown>) {
    const next = new URLSearchParams()
    for (const [name, value] of Object.entries(values)) {
      if (name === 'page' ? value !== 1 : value !== defaults[name as K]) next.set(name, String(value))
    }
    return next.toString()
  }
  /** The same list with other values, for a link. */
  const linkTo = (change: Partial<Record<K, string>>) => `?${address({ ...query, page: 1, ...change })}`
  return { query, apply, linkTo }
}
