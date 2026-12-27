import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, effectScope, h } from 'vue'
import { createMemoryHistory, createRouter, createWebHistory, RouterView, type Router } from 'vue-router'
import { vueRouterSource } from '../routed/vue-router-source'
import { useListRows, useUrlQuery } from '../src/blocks/use-list-query'
import { historySource, type UrlSource } from '../src/blocks/url-source'

// One list of cases for every place the query can live. The query has each kind of value a filter can have.
type Query = { page: number; term: string; sort: string; min: number | null; active: boolean | null; tags: string[] }
type Result = { rows: string[]; total: number }
const CLEARED = { term: '', sort: '', min: null, active: null, tags: [] as string[] }

const read = (search: string): Query => {
  const params = new URLSearchParams(search)
  const active = params.get('active')
  return {
    page: Number(params.get('page')) || 1,
    term: params.get('term') ?? '',
    sort: params.get('sort') ?? '',
    min: params.has('min') ? Number(params.get('min')) : null,
    active: active === null ? null : active === '1',
    tags: params.getAll('tag'),
  }
}
const write = (search: string, query: Query) => {
  const params = new URLSearchParams(search)
  for (const key of ['page', 'term', 'sort', 'min', 'active', 'tag']) params.delete(key)
  if (query.page > 1) params.set('page', String(query.page))
  if (query.term) params.set('term', query.term)
  if (query.sort) params.set('sort', query.sort)
  if (query.min !== null) params.set('min', String(query.min))
  if (query.active !== null) params.set('active', query.active ? '1' : '0')
  for (const tag of query.tags) params.append('tag', tag)
  return params.size ? `?${params}` : ''
}

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await new Promise((resolve) => setTimeout(resolve, 5))
    await flushPromises()
  }
}
const travel = async (step: 'back' | 'forward') => {
  const moved = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }))
  history[step]()
  await moved
  await settle()
}
const deferred = <T>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => (resolve = done))
  return { promise, resolve }
}
const answer = (query: Query): Promise<Result> => Promise.resolve({ rows: [`${query.term || 'all'}-${query.page}`], total: 6 })

const undo: Array<() => void> = []
afterEach(() => undo.splice(0).reverse().forEach((step) => step()))

/** A new last entry, so that no forward entry of the case before is left to be cut off. */
const enter = (start: string) => history.pushState(null, '', start)

async function webRouter(start: string) {
  enter(start)
  const web = createWebHistory()
  const page = { render: () => null }
  const router = createRouter({ history: web, routes: [{ path: '/', component: page }, { path: '/org/:id', component: page }, { path: '/other', component: page }] })
  undo.push(() => web.destroy())
  await router.push(start)
  return router
}
const SOURCES: Record<string, (start: string) => Promise<UrlSource>> = {
  'History API': async (start) => {
    enter(start)
    return historySource
  },
  'Vue Router': async (start) => vueRouterSource(await webRouter(start)),
}

function screenOf(source: UrlSource, load: (query: Query, signal: AbortSignal) => Promise<Result>) {
  const scope = effectScope()
  undo.push(() => scope.stop())
  return scope.run(() => {
    const url = useUrlQuery<Query>({ read, write, cleared: CLEARED, source })
    const list = useListRows(() => url.query.value, {
      load,
      pageSize: 2,
      isFiltered: (query) => Boolean(query.term),
      onPageChange: (page, correction) => (correction ? url.correctPage(page) : url.setPage(page)),
    })
    return { url, list, leave: () => scope.stop() }
  })!
}

describe.each(Object.entries(SOURCES))('the query in the address: %s', (_, open) => {
  const start = async (address: string, load = vi.fn(answer)) => {
    const screen = screenOf(await open(address), load)
    await settle()
    return { ...screen, load }
  }

  it('deep link: takes the state of the address with one request and no new entry', async () => {
    const source = await open('/?term=a&page=2&tag=x&tag=y&keep=1#part')
    const before = history.length
    const load = vi.fn(answer)
    const { url, list } = screenOf(source, load)
    await settle()
    expect(url.query.value).toEqual({ ...CLEARED, term: 'a', page: 2, tags: ['x', 'y'] })
    expect(load).toHaveBeenCalledTimes(1)
    expect(list.rows.value).toEqual(['a-2'])
    expect(history.length).toBe(before)
    expect(location.hash).toBe('#part')
  })

  it('filter: goes to page 1, adds an entry and sends one request', async () => {
    const { url, load } = await start('/?page=3')
    const before = history.length
    load.mockClear()
    url.apply({ ...CLEARED, term: 'b' })
    await settle()
    expect(location.search).toBe('?term=b')
    expect(history.length).toBe(before + 1)
    expect(load.mock.calls.map(([query]) => query)).toEqual([{ ...CLEARED, term: 'b', page: 1 }])
    // The same filters again: nothing changes.
    url.apply({ ...CLEARED, term: 'b' })
    await settle()
    expect(history.length).toBe(before + 1)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('pagination: keeps the filters', async () => {
    const { list, load } = await start('/?term=a')
    load.mockClear()
    list.toPage(2)
    await settle()
    expect(new URLSearchParams(location.search).get('term')).toBe('a')
    expect(new URLSearchParams(location.search).get('page')).toBe('2')
    expect(list.rows.value).toEqual(['a-2'])
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('sorting: is part of the query', async () => {
    const { url, load } = await start('/?term=a&page=2')
    load.mockClear()
    url.apply({ ...CLEARED, term: 'a', sort: '-name' })
    await settle()
    expect(read(location.search)).toEqual({ ...CLEARED, term: 'a', sort: '-name', page: 1 })
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('serialization: numbers, booleans, empty values and lists come back the same, defaults stay out, other keys are kept', async () => {
    const { url } = await start('/?keep=1&list=1&list=2')
    const filters = { term: 'a b&c=d+é/?', sort: '', min: 0, active: false, tags: ['one', 'two & three'] }
    url.apply(filters)
    await settle()
    expect(read(location.search)).toEqual({ ...filters, page: 1 })
    const params = new URLSearchParams(location.search)
    expect(params.has('page') || params.has('sort')).toBe(false)
    expect([params.get('keep'), params.getAll('list')]).toEqual(['1', ['1', '2']])
    url.clear()
    await settle()
    expect(location.search).toBe('?keep=1&list=1&list=2')
  })

  it('back and forward: restore the query with one request each', async () => {
    const { url, list, load } = await start('/')
    url.apply({ ...CLEARED, tags: ['x', 'y'], term: 'a' })
    await settle()
    url.setPage(2)
    await settle()
    const before = history.length
    load.mockClear()
    await travel('back')
    expect(url.query.value).toEqual({ ...CLEARED, tags: ['x', 'y'], term: 'a', page: 1 })
    expect(list.rows.value).toEqual(['a-1'])
    expect(load).toHaveBeenCalledTimes(1)
    await travel('back')
    expect(url.query.value).toEqual({ ...CLEARED, page: 1 })
    expect(load).toHaveBeenCalledTimes(2)
    await travel('forward')
    expect(list.rows.value).toEqual(['a-1'])
    expect(load).toHaveBeenCalledTimes(3)
    expect(history.length).toBe(before)
  })

  it('reset: clears the filters and the page', async () => {
    const { url, load } = await start('/?term=a&min=5&active=1&tag=x&page=3')
    load.mockClear()
    url.clear()
    await settle()
    expect(location.search).toBe('')
    expect(url.query.value).toEqual({ ...CLEARED, page: 1 })
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('replace: filters applied while typing, and a corrected page, add no entry', async () => {
    const { url, list } = await start('/?page=9', vi.fn((query: Query) => Promise.resolve({ rows: query.page > 3 ? [] : ['x'], total: 6 })))
    const before = history.length
    expect(location.search).toBe('?page=3')
    expect(list.rows.value).toEqual(['x'])
    url.apply({ ...CLEARED, term: 'typed' }, { replace: true })
    await settle()
    expect(location.search).toBe('?term=typed')
    expect(history.length).toBe(before)
  })

  it('several changes in one go: the last one wins, in the address and in the query', async () => {
    const { url } = await start('/?keep=1')
    url.apply({ ...CLEARED, term: 'a' })
    url.setPage(2)
    url.apply({ ...CLEARED, term: 'b' })
    url.clear()
    await settle()
    expect(url.query.value).toEqual({ ...CLEARED, page: 1 })
    expect(location.search).toBe('?keep=1')
    url.apply({ ...CLEARED, term: 'a' })
    url.setPage(2)
    await settle()
    expect(url.query.value).toEqual({ ...CLEARED, term: 'a', page: 2 })
    expect(read(location.search)).toEqual(url.query.value)
  })

  it('stale answer and cancel: the older request is aborted, and its late answer is dropped', async () => {
    const answers = [deferred<Result>(), deferred<Result>()]
    const signals: AbortSignal[] = []
    const { url, list } = await start('/', vi.fn((_: Query, signal?: AbortSignal) => answers[signals.push(signal!) - 1]!.promise))
    url.apply({ ...CLEARED, term: 'new' })
    await settle()
    expect(signals.map((signal) => signal.aborted)).toEqual([true, false])
    answers[1]!.resolve({ rows: ['newer'], total: 1 })
    await settle()
    answers[0]!.resolve({ rows: ['older'], total: 1 })
    await settle()
    expect(list.rows.value).toEqual(['newer'])
  })

  it('unmount: aborts the request, writes no state and follows the address no more', async () => {
    const late = deferred<Result>()
    const signals: AbortSignal[] = []
    const { url, list, leave, load } = await start('/', vi.fn((query: Query, signal?: AbortSignal) => (signals.push(signal!), query.term === 'b' ? late.promise : answer(query))))
    url.apply({ ...CLEARED, term: 'a' })
    await settle()
    url.apply({ ...CLEARED, term: 'b' })
    leave()
    await settle()
    expect(signals.at(-1)!.aborted).toBe(true)
    late.resolve({ rows: ['late'], total: 1 })
    const [query, calls] = [url.query.value, load.mock.calls.length]
    await settle()
    await travel('back')
    expect(url.query.value).toBe(query)
    expect(list.rows.value).toEqual(['a-1'])
    expect(load).toHaveBeenCalledTimes(calls)
  })
})

describe('Vue Router', () => {
  const start = async (address: string, prepare?: (router: Router) => void) => {
    const router = await webRouter(address)
    prepare?.(router)
    const load = vi.fn(answer)
    const screen = screenOf(vueRouterSource(router), load)
    await settle()
    return { ...screen, load, router }
  }

  it('the router knows the address, and its hash and other keys stay', async () => {
    const { url, router } = await start('/?keep=1#part')
    url.apply({ ...CLEARED, term: 'a', tags: ['x', 'y'] })
    await settle()
    expect(router.currentRoute.value.query).toEqual({ keep: '1', term: 'a', tag: ['x', 'y'] })
    expect(router.currentRoute.value.hash).toBe('#part')
  })

  it('follows a link to the same screen with one request', async () => {
    const { url, load, router } = await start('/?term=a&page=2')
    load.mockClear()
    await router.push({ path: '/', query: { term: 'link' } })
    await settle()
    expect(url.query.value).toEqual({ ...CLEARED, term: 'link', page: 1 })
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('a refused navigation puts the query back to the address', async () => {
    const { url, list } = await start('/?term=a', (router) => router.beforeEach((to) => to.query.term !== 'no'))
    url.apply({ ...CLEARED, term: 'no' })
    await settle()
    expect(location.search).toBe('?term=a')
    expect(url.query.value).toEqual({ ...CLEARED, term: 'a', page: 1 })
    expect(list.rows.value).toEqual(['a-1'])
  })

  it('a screen kept alive behind another one keeps its query, sends nothing and writes nothing', async () => {
    const { url, load, router } = await start('/?term=a')
    await router.push('/other?term=not-mine')
    await settle()
    expect(url.query.value.term).toBe('a')
    expect(load).toHaveBeenCalledTimes(1)
    url.correctPage(2)
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/other?term=not-mine')
  })

  it('works in a memory history, without the address of the browser', async () => {
    history.replaceState(null, '', '/?term=browser')
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] })
    await router.push('/?term=memory')
    const { url } = screenOf(vueRouterSource(router), answer)
    url.setPage(2)
    await settle()
    expect(router.currentRoute.value.fullPath).toBe('/?page=2&term=memory')
    expect(location.search).toBe('?term=browser')
  })

  it('leaving for another screen sends no request; another record of the same route keeps following', async () => {
    const load = vi.fn(answer)
    const queries: Query[] = []
    const List = defineComponent(() => {
      const url = useUrlQuery<Query>({ read, write, cleared: CLEARED, source: vueRouterSource(router) })
      useListRows(() => url.query.value, { load, pageSize: 2, isFiltered: () => false, onPageChange: url.setPage })
      return () => (queries.push(url.query.value), h('p', url.query.value.term))
    })
    history.replaceState(null, '', '/org/1?term=a')
    const web = createWebHistory()
    undo.push(() => web.destroy())
    const router = createRouter({ history: web, routes: [{ path: '/org/:id', component: List }, { path: '/other', component: { render: () => h('p', 'other') } }] })
    await router.push('/org/1?term=a')
    const wrapper = mount(RouterView, { global: { plugins: [router] } })
    undo.push(() => wrapper.unmount())
    await settle()
    expect(load).toHaveBeenCalledTimes(1)
    await router.push('/org/2?term=b')
    await settle()
    expect(wrapper.text()).toBe('b')
    expect(load).toHaveBeenCalledTimes(2)
    await router.push('/other')
    await settle()
    expect(wrapper.text()).toBe('other')
    expect(load).toHaveBeenCalledTimes(2)
    await travel('back')
    expect(wrapper.text()).toBe('b')
    expect(load).toHaveBeenCalledTimes(3)
  })
})
