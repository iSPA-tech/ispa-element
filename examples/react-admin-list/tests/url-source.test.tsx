import { act, cleanup, render } from '@testing-library/react'
import { createContext, useContext, type ReactNode } from 'react'
import { BrowserRouter, createBrowserRouter, createMemoryRouter, Route, RouterProvider, Routes, useBlocker, useNavigate, type NavigateFunction } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useReactRouterSource } from '../routed/react-router-source'
import { useListRows, useUrlQuery } from '../src/blocks/use-list-query'
import { historySource, type UrlSource } from '../src/blocks/url-source'
import { deferred, settle, travel } from './helpers'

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

const answer = (query: Query): Promise<Result> => Promise.resolve({ rows: [`${query.term || 'all'}-${query.page}`], total: 6 })
type Load = (query: Query, signal: AbortSignal) => Promise<Result>

/** What the list on the page has now. */
let url: ReturnType<typeof useUrlQuery<Query>>
let list: ReturnType<typeof useListRows<Query, string>>
let navigate: NavigateFunction
function List({ source, load }: { source: UrlSource; load: Load }) {
  url = useUrlQuery<Query>({ read, write, cleared: CLEARED, source })
  list = useListRows(url.query, {
    load,
    pageSize: 2,
    isFiltered: (query) => Boolean(query.term),
    onPageChange: (page, correction) => (correction ? url.correctPage(page) : url.setPage(page)),
  })
  return <p>{url.query.term}</p>
}
const LoadContext = createContext<Load>(answer)
function RoutedList() {
  navigate = useNavigate()
  return <List source={useReactRouterSource()} load={useContext(LoadContext)} />
}
/** A blocker works in a data router only. */
function GuardedList() {
  useBlocker(({ nextLocation }) => nextLocation.search.includes('term=no'))
  return <RoutedList />
}

const SOURCES: Record<string, (load: Load) => ReactNode> = {
  'History API': (load) => <List source={historySource} load={load} />,
  'React Router, <BrowserRouter>': (load) => (
    <LoadContext value={load}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RoutedList />} />
          <Route path="/org/:id" element={<RoutedList />} />
          <Route path="/other" element={<p>other</p>} />
        </Routes>
      </BrowserRouter>
    </LoadContext>
  ),
  'React Router, createBrowserRouter with a slow loader': (load) => {
    const loader = async () => {
      await new Promise((resolve) => setTimeout(resolve, 3))
      return null
    }
    const router = createBrowserRouter([
      { path: '/', element: <GuardedList />, loader, HydrateFallback: () => null },
      { path: '/org/:id', element: <GuardedList />, loader, HydrateFallback: () => null },
      { path: '/other', element: <p>other</p> },
    ])
    undo.push(() => router.dispose())
    return (
      <LoadContext value={load}>
        <RouterProvider router={router} />
      </LoadContext>
    )
  },
}
const undo: Array<() => void> = []
afterEach(() => {
  cleanup()
  undo.splice(0).forEach((step) => step())
})

/** Opens the list at an address that is a new last entry, so that no forward entry of the case before is left to be cut off. */
async function open(name: string, address: string, load = vi.fn<Load>(answer)) {
  history.pushState(null, '', address)
  const before = history.length
  const { unmount } = render(SOURCES[name]!(load))
  await settle()
  return { load, leave: unmount, before }
}
const change = async (step: () => void) => {
  act(step)
  await settle()
}

describe.each(Object.keys(SOURCES))('the query in the address: %s', (name) => {
  const start = (address: string, load?: ReturnType<typeof vi.fn<Load>>) => open(name, address, load)

  it('deep link: takes the state of the address with one request and no new entry', async () => {
    const { load, before } = await start('/?term=a&page=2&tag=x&tag=y&keep=1#part')
    expect(url.query).toEqual({ ...CLEARED, term: 'a', page: 2, tags: ['x', 'y'] })
    expect(load).toHaveBeenCalledTimes(1)
    expect(list.rows).toEqual(['a-2'])
    expect(history.length).toBe(before)
    expect(location.hash).toBe('#part')
  })

  it('filter: goes to page 1, adds an entry and sends one request', async () => {
    const { load } = await start('/?page=3')
    const before = history.length
    load.mockClear()
    await change(() => url.apply({ ...CLEARED, term: 'b' }))
    expect(location.search).toBe('?term=b')
    expect(history.length).toBe(before + 1)
    expect(load.mock.calls.map(([query]) => query)).toEqual([{ ...CLEARED, term: 'b', page: 1 }])
    // The same filters again: nothing changes.
    await change(() => url.apply({ ...CLEARED, term: 'b' }))
    expect(history.length).toBe(before + 1)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('pagination: keeps the filters', async () => {
    const { load } = await start('/?term=a')
    load.mockClear()
    await change(() => list.toPage(2))
    expect(new URLSearchParams(location.search).get('term')).toBe('a')
    expect(new URLSearchParams(location.search).get('page')).toBe('2')
    expect(list.rows).toEqual(['a-2'])
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('sorting: is part of the query', async () => {
    const { load } = await start('/?term=a&page=2')
    load.mockClear()
    await change(() => url.apply({ ...CLEARED, term: 'a', sort: '-name' }))
    expect(read(location.search)).toEqual({ ...CLEARED, term: 'a', sort: '-name', page: 1 })
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('serialization: numbers, booleans, empty values and lists come back the same, defaults stay out, other keys are kept', async () => {
    await start('/?keep=1&list=1&list=2')
    const filters = { term: 'a b&c=d+é/?', sort: '', min: 0, active: false, tags: ['one', 'two & three'] }
    await change(() => url.apply(filters))
    expect(read(location.search)).toEqual({ ...filters, page: 1 })
    const params = new URLSearchParams(location.search)
    expect(params.has('page') || params.has('sort')).toBe(false)
    expect([params.get('keep'), params.getAll('list')]).toEqual(['1', ['1', '2']])
    await change(() => url.clear())
    expect(location.search).toBe('?keep=1&list=1&list=2')
  })

  it('back and forward: restore the query with one request each', async () => {
    const { load } = await start('/')
    await change(() => url.apply({ ...CLEARED, tags: ['x', 'y'], term: 'a' }))
    await change(() => url.setPage(2))
    const before = history.length
    load.mockClear()
    await travel('back')
    expect(url.query).toEqual({ ...CLEARED, tags: ['x', 'y'], term: 'a', page: 1 })
    expect(list.rows).toEqual(['a-1'])
    expect(load).toHaveBeenCalledTimes(1)
    await travel('back')
    expect(url.query).toEqual({ ...CLEARED, page: 1 })
    expect(load).toHaveBeenCalledTimes(2)
    await travel('forward')
    expect(list.rows).toEqual(['a-1'])
    expect(load).toHaveBeenCalledTimes(3)
    expect(history.length).toBe(before)
  })

  it('reset: clears the filters and the page', async () => {
    const { load } = await start('/?term=a&min=5&active=1&tag=x&page=3')
    load.mockClear()
    await change(() => url.clear())
    expect(location.search).toBe('')
    expect(url.query).toEqual({ ...CLEARED, page: 1 })
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('replace: filters applied while typing, and a corrected page, add no entry', async () => {
    await start('/?page=9', vi.fn<Load>((query) => Promise.resolve({ rows: query.page > 3 ? [] : ['x'], total: 6 })))
    const before = history.length
    expect(location.search).toBe('?page=3')
    expect(list.rows).toEqual(['x'])
    await change(() => url.apply({ ...CLEARED, term: 'typed' }, { replace: true }))
    expect(location.search).toBe('?term=typed')
    expect(history.length).toBe(before)
  })

  it('several changes in one go: the last one wins, in the address and in the query', async () => {
    await start('/?keep=1')
    await change(() => {
      url.apply({ ...CLEARED, term: 'a' })
      url.setPage(2)
      url.apply({ ...CLEARED, term: 'b' })
      url.clear()
    })
    expect(url.query).toEqual({ ...CLEARED, page: 1 })
    expect(location.search).toBe('?keep=1')
    await change(() => {
      url.apply({ ...CLEARED, term: 'a' })
      url.setPage(2)
    })
    expect(url.query).toEqual({ ...CLEARED, term: 'a', page: 2 })
    expect(read(location.search)).toEqual(url.query)
  })

  it('stale answer and cancel: the older request is aborted, and its late answer is dropped', async () => {
    const answers = [deferred<Result>(), deferred<Result>()]
    const signals: AbortSignal[] = []
    await start('/', vi.fn<Load>((_, signal) => answers[signals.push(signal) - 1]!.promise))
    await change(() => url.apply({ ...CLEARED, term: 'new' }))
    expect(signals.map((signal) => signal.aborted)).toEqual([true, false])
    answers[1]!.resolve({ rows: ['newer'], total: 1 })
    await settle()
    answers[0]!.resolve({ rows: ['older'], total: 1 })
    await settle()
    expect(list.rows).toEqual(['newer'])
  })

  it('unmount: aborts the request, writes no state and follows the address no more', async () => {
    const late = deferred<Result>()
    const signals: AbortSignal[] = []
    const { leave, load } = await start('/', vi.fn<Load>((query, signal) => (signals.push(signal), query.term === 'b' ? late.promise : answer(query))))
    await change(() => url.apply({ ...CLEARED, term: 'a' }))
    act(() => url.apply({ ...CLEARED, term: 'b' }))
    leave()
    await settle()
    expect(signals.at(-1)?.aborted).toBe(true)
    late.resolve({ rows: ['late'], total: 1 })
    const [query, calls] = [url.query, load.mock.calls.length]
    await settle()
    await travel('back')
    expect(url.query).toBe(query)
    expect(list.rows).toEqual(['a-1'])
    expect(load).toHaveBeenCalledTimes(calls)
  })
})

describe.each(Object.keys(SOURCES).slice(1))('%s', (name) => {
  it('follows a link to the same screen with one request', async () => {
    const { load } = await open(name, '/?term=a&page=2')
    load.mockClear()
    await change(() => void navigate('/?term=link'))
    expect(url.query).toEqual({ ...CLEARED, term: 'link', page: 1 })
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('leaving for another screen sends no request; another record of the same route keeps following', async () => {
    const { load } = await open(name, '/org/1?term=a')
    await change(() => void navigate('/org/2?term=b'))
    expect(document.body.textContent).toBe('b')
    expect(load).toHaveBeenCalledTimes(2)
    await change(() => void navigate('/other'))
    expect(document.body.textContent).toBe('other')
    expect(load).toHaveBeenCalledTimes(2)
    await travel('back')
    expect(document.body.textContent).toBe('b')
    expect(load).toHaveBeenCalledTimes(3)
  })
})

describe('React Router, a data router', () => {
  it('a blocked navigation puts the query back to the address', async () => {
    await open(Object.keys(SOURCES)[2]!, '/?term=a')
    await change(() => url.apply({ ...CLEARED, term: 'no' }))
    expect(location.search).toBe('?term=a')
    expect(url.query).toEqual({ ...CLEARED, term: 'a', page: 1 })
    expect(list.rows).toEqual(['a-1'])
  })

  it('works in a memory history, without the address of the browser', async () => {
    history.replaceState(null, '', '/?term=browser')
    const router = createMemoryRouter([{ path: '/', element: <RoutedList /> }], { initialEntries: ['/?term=memory'] })
    render(<RouterProvider router={router} />)
    await settle()
    await change(() => url.setPage(2))
    expect(router.state.location.search).toBe('?page=2&term=memory')
    expect(location.search).toBe('?term=browser')
  })
})
