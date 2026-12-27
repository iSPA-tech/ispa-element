import { computed, onScopeDispose, readonly, ref, shallowRef, watch } from 'vue'

/** The query of a list: a page number and any filters. */
export type PagedQuery = { page: number }

/**
 * The applied query, kept in the address so that reload, a shared link, Back and Forward work.
 * A change made by the person adds a history entry. Loading the screen and correcting a page replace the entry,
 * and an entry restored by Back or Forward is only read.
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
  const query = shallowRef<Q>(options.read(location.search))
  const address = (next: Q) => `${location.pathname}${options.write(location.search, next)}${location.hash}`
  const replace = (next: Q) => history.replaceState(history.state, '', address(next))
  replace(query.value)

  function change(next: Q, replacing = false) {
    const changed = address(next) !== `${location.pathname}${location.search}${location.hash}`
    query.value = next
    if (replacing) replace(next)
    else if (changed) history.pushState(null, '', address(next))
  }

  const restore = () => (query.value = options.read(location.search))
  window.addEventListener('popstate', restore)
  onScopeDispose(() => window.removeEventListener('popstate', restore))

  /** New filters start at page 1. Use `replace` for filters that apply while the person types. */
  const apply = (filters: Omit<Q, 'page'>, how?: { replace?: boolean }) => change({ ...filters, page: 1 } as Q, how?.replace)

  return {
    query,
    apply,
    clear: () => apply(options.cleared),
    setPage: (page: number) => change({ ...query.value, page }),
    /** The page in the address does not exist: go to another one without a history entry. */
    correctPage: (page: number) => change({ ...query.value, page }, true),
  }
}

/**
 * The rows of the current query. It loads again when a value of the query changes and drops the answer of an
 * older request. A failed request keeps the rows, the total and `shown` of the last good answer.
 */
export function useListRows<Q extends PagedQuery, R>(
  query: () => Q,
  options: {
    load: (query: Q, signal: AbortSignal) => Promise<{ rows: R[]; total: number }>
    pageSize: number
    /** Tells "nothing matches the filters" from "there are no records". */
    isFiltered: (query: Q) => boolean
    /** Another page is wanted. `correction` marks a page past the end, for example after its last row was deleted. */
    onPageChange: (page: number, correction?: boolean) => void
  },
) {
  const rows = shallowRef<R[]>([])
  const total = ref(0)
  const loading = ref(true)
  const failed = ref(false)
  /** The query the shown rows belong to. */
  const shown = shallowRef<Q>({ ...query() })

  let latest = 0
  let controller: AbortController | undefined

  async function run(quiet = false) {
    const id = ++latest
    const asked = { ...query() }
    controller?.abort()
    controller = new AbortController()
    if (!quiet) loading.value = true
    failed.value = false
    try {
      const result = await options.load(asked, controller.signal)
      // A late answer of an older request is dropped, also when `load` ignores the signal.
      if (id !== latest) return
      if (!result.rows.length && result.total > 0) return options.onPageChange(Math.ceil(result.total / options.pageSize), true)
      rows.value = result.rows
      total.value = result.total
      shown.value = asked
      loading.value = false
    } catch {
      if (id !== latest) return
      loading.value = false
      failed.value = true
    }
  }

  const values = () => {
    const current = query()
    return JSON.stringify(current, Object.keys(current).sort())
  }
  watch(values, () => run(), { immediate: true })
  onScopeDispose(() => {
    latest++
    controller?.abort()
  })

  return {
    rows,
    total: readonly(total),
    loading: readonly(loading),
    failed: readonly(failed),
    shown,
    filtered: computed(() => options.isFiltered(shown.value)),
    /** The page the pager shows. After a failure it stays with the rows it belongs to. */
    page: computed(() => (failed.value ? shown.value : query()).page),
    /** For the pager. Pressing the page that failed loads it again. */
    toPage(page: number) {
      if (page === query().page) void run()
      else options.onPageChange(page)
    },
    /** Loads the current query again and covers the rows meanwhile. Also the retry. */
    reload: () => run(),
    /** Loads the current query again without covering the rows, for example after a save. */
    refresh: () => run(true),
  }
}
