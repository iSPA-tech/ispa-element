import { computed, watch, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PAGE_SIZE, type Page } from './data/api'

/**
 * The filters and the page of a list live in the address, so a reload, a link, Back and Forward keep them.
 * A value equal to its default is left out of the address. A changed filter goes back to page 1.
 * `allowed` lists the values of a filter: another one in the address counts as the default.
 */
export function useListQuery<K extends string>(defaults: Record<K, string>, allowed: Partial<Record<K, readonly string[]>> = {}) {
  const route = useRoute()
  const router = useRouter()
  const path = route.path

  const query = computed(() => {
    const out = {} as Record<K, string>
    for (const key in defaults) {
      const value = route.query[key]
      out[key] = typeof value === 'string' && (allowed[key]?.includes(value) ?? true) ? value : defaults[key]
    }
    return { ...out, page: Math.max(1, Math.floor(Number(route.query.page)) || 1) }
  })

  function apply(change: Partial<Record<K, string> & { page: number }>, how: 'push' | 'replace' = 'push') {
    if (route.path !== path) return
    const next: Record<string, unknown> = { ...query.value, page: 1, ...change }
    const address: Record<string, string> = {}
    for (const [key, value] of Object.entries(next)) {
      if (key === 'page' ? value !== 1 : value !== defaults[key as K]) address[key] = String(value)
    }
    void router[how]({ query: address })
  }

  /** A page past the end, for example after its last row left the list. */
  function keepInRange(data: Ref<Page<unknown> | undefined>) {
    watch(data, (result) => {
      if (result && !result.rows.length && result.total) apply({ page: Math.ceil(result.total / PAGE_SIZE) } as never, 'replace')
    })
  }

  return { query, apply, keepInRange }
}
