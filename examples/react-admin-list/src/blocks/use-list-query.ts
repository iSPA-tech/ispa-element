import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** The query of a list: a page number and any filters. */
export type PagedQuery = { page: number }

/**
 * The applied query, kept in the address so that reload, a shared link, Back and Forward work.
 * A change made by the person adds a history entry. Loading the screen and correcting a page replace the entry,
 * and an entry restored by Back or Forward is only read. The options are read once.
 *
 * It writes to `history` directly. A screen with a router must write through the router instead.
 */
export function useUrlQuery<Q extends PagedQuery>(options: {
  /** Reads a query from a search string such as `?q=a&page=2`. */
  read: (search: string) => Q
  /** Writes the query over a search string and keeps the parameters it does not own. */
  write: (search: string, query: Q) => string
  /** The filters with nothing chosen. */
  cleared: Omit<Q, 'page'>
}) {
  const [query, setQuery] = useState(() => options.read(location.search))
  /** The query as of the last change, so that several changes in one event build on each other. */
  const current = useRef(query)

  const [actions] = useState(() => {
    const { read, write, cleared } = options
    const address = (next: Q) => `${location.pathname}${write(location.search, next)}${location.hash}`
    const replace = (next: Q) => history.replaceState(history.state, '', address(next))
    const show = (next: Q) => {
      current.current = next
      setQuery(() => next)
    }
    function change(next: Q, replacing = false) {
      const changed = address(next) !== `${location.pathname}${location.search}${location.hash}`
      show(next)
      if (replacing) replace(next)
      else if (changed) history.pushState(null, '', address(next))
    }
    /** New filters start at page 1. Use `replace` for filters that apply while the person types. */
    const apply = (filters: Omit<Q, 'page'>, how?: { replace?: boolean }) => change({ ...filters, page: 1 } as Q, how?.replace)
    return {
      apply,
      clear: () => apply(cleared),
      setPage: (page: number) => change({ ...current.current, page }),
      /** The page in the address does not exist: go to another one without a history entry. */
      correctPage: (page: number) => change({ ...current.current, page }, true),
      /** Takes over the address of the first load, then follows Back and Forward. Returns the undo. */
      listen() {
        replace(current.current)
        const restore = () => show(read(location.search))
        window.addEventListener('popstate', restore)
        return () => window.removeEventListener('popstate', restore)
      },
    }
  })
  useEffect(() => actions.listen(), [actions])

  const { apply, clear, setPage, correctPage } = actions
  return { query, apply, clear, setPage, correctPage }
}

/**
 * The rows of the current query. It loads again when a value of the query changes and drops the answer of an
 * older request. A failed request keeps the rows, the total and `shown` of the last good answer.
 */
export function useListRows<Q extends PagedQuery, R>(
  query: Q,
  options: {
    load: (query: Q, signal: AbortSignal) => Promise<{ rows: R[]; total: number }>
    pageSize: number
    /** Tells "nothing matches the filters" from "there are no records". */
    isFiltered: (query: Q) => boolean
    /** Another page is wanted. `correction` marks a page past the end, for example after its last row was deleted. */
    onPageChange: (page: number, correction?: boolean) => void
  },
) {
  const [state, setState] = useState(() => ({
    rows: [] as R[],
    total: 0,
    loading: true,
    failed: false,
    /** The query the shown rows belong to. */
    shown: { ...query } as Q,
  }))

  // The newest query and callbacks, for functions that keep their identity.
  const now = useRef({ query, options })
  useLayoutEffect(() => {
    now.current = { query, options }
  })
  const latest = useRef(0)
  const controller = useRef<AbortController>(undefined)

  const run = useCallback(async (quiet = false) => {
    const id = ++latest.current
    const asked = { ...now.current.query }
    controller.current?.abort()
    controller.current = new AbortController()
    setState((last) => ({ ...last, loading: quiet ? last.loading : true, failed: false }))
    try {
      const result = await now.current.options.load(asked, controller.current.signal)
      // A late answer of an older request is dropped, also when `load` ignores the signal.
      if (id !== latest.current) return
      const { pageSize, onPageChange } = now.current.options
      if (!result.rows.length && result.total > 0) return onPageChange(Math.ceil(result.total / pageSize), true)
      setState({ rows: result.rows, total: result.total, loading: false, failed: false, shown: asked })
    } catch {
      if (id !== latest.current) return
      setState((last) => ({ ...last, loading: false, failed: true }))
    }
  }, [])

  const values = JSON.stringify(query, Object.keys(query).sort())
  // A layout effect, so the screen is never painted with the new query and without the loading state.
  useLayoutEffect(() => {
    void run()
    return () => {
      latest.current++
      controller.current?.abort()
    }
  }, [values, run])

  return {
    ...state,
    filtered: options.isFiltered(state.shown),
    /** The page the pager shows. After a failure it stays with the rows it belongs to. */
    page: (state.failed ? state.shown : query).page,
    /** For the pager. Pressing the page that failed loads it again. */
    toPage: useCallback(
      (page: number) => {
        if (page === now.current.query.page) void run()
        else now.current.options.onPageChange(page)
      },
      [run],
    ),
    /** Loads the current query again and covers the rows meanwhile. Also the retry. */
    reload: useCallback(() => void run(), [run]),
    /** Loads the current query again without covering the rows, for example after a save. */
    refresh: useCallback(() => void run(true), [run]),
  }
}
