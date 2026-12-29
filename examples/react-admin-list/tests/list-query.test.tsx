import { act, fireEvent, render, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/App'
import { useListRows, useUrlQuery } from '../src/blocks/use-list-query'
import { createFakeApi } from '../src/fake-api'
import { en } from '../src/locales/en'
import { all, deferred, get, settle, text, travel } from './helpers'

// Nothing here knows the record type of the example or its fake API: a query is any object with a page.
type Query = { term: string; page: number }
type Result = { rows: string[]; total: number }

const read = (search: string): Query => {
  const params = new URLSearchParams(search)
  return { term: params.get('term') ?? '', page: Number(params.get('page')) || 1 }
}
const write = (search: string, query: Query) => {
  const params = new URLSearchParams(search)
  if (query.term) params.set('term', query.term)
  else params.delete('term')
  if (query.page > 1) params.set('page', String(query.page))
  else params.delete('page')
  return params.size ? `?${params}` : ''
}

function setup(load: (query: Query, signal: AbortSignal) => Promise<Result>) {
  const onPageChange = vi.fn()
  const hook = renderHook(() => {
    const url = useUrlQuery<Query>({ read, write, cleared: { term: '' } })
    onPageChange.mockImplementation((page: number, correction?: boolean) => (correction ? url.correctPage(page) : url.setPage(page)))
    const list = useListRows(url.query, { load, pageSize: 2, isFiltered: (query: Query) => Boolean(query.term), onPageChange })
    return { url, list }
  })
  return {
    get url() {
      return hook.result.current.url
    },
    get list() {
      return hook.result.current.list
    },
    onPageChange,
    unmount: hook.unmount,
  }
}
const answer = (query: Query) => Promise.resolve({ rows: [`${query.term || 'all'}-${query.page}`], total: 6 })

beforeEach(() => history.replaceState(null, '', '/'))

describe('list query composables', () => {
  it('drops the answer of an older request, also when load ignores the signal', async () => {
    const answers = [deferred<Result>(), deferred<Result>()]
    let call = 0
    const screen = setup(() => answers[call++]!.promise)
    act(() => screen.url.apply({ term: 'new' }))
    await settle()
    answers[1]!.resolve({ rows: ['newer'], total: 1 })
    await settle()
    answers[0]!.resolve({ rows: ['older'], total: 1 })
    await settle()
    expect(screen.list.rows).toEqual(['newer'])
  })

  it('goes to page 1 when the filters are cleared', async () => {
    history.replaceState(null, '', '/?term=a&page=3')
    const screen = setup(answer)
    act(() => screen.url.clear())
    await settle()
    expect(screen.url.query).toEqual({ term: '', page: 1 })
    expect(location.search).toBe('')
  })

  it('adds one history entry per user change and none for an unchanged address', () => {
    const push = vi.spyOn(history, 'pushState')
    const screen = setup(answer)
    act(() => {
      screen.url.apply({ term: 'a' })
      screen.url.apply({ term: 'a' })
      screen.url.setPage(2)
      screen.url.clear()
    })
    expect(push).toHaveBeenCalledTimes(3)
    push.mockRestore()
  })

  it('replaces the entry on first load, on a page correction and when asked to', () => {
    history.replaceState(null, '', '/?page=1&keep=1')
    const push = vi.spyOn(history, 'pushState')
    const screen = setup(answer)
    expect(location.search).toBe('?keep=1')
    act(() => {
      screen.url.correctPage(2)
      screen.url.apply({ term: 'typed' }, { replace: true })
    })
    expect(location.search).toBe('?keep=1&term=typed')
    expect(push).not.toHaveBeenCalled()
    push.mockRestore()
  })

  it('restores the query on back and forward with one request each and no new entry', async () => {
    const load = vi.fn(answer)
    const screen = setup(load)
    await settle()
    act(() => screen.url.apply({ term: 'a' }))
    await settle()
    act(() => screen.url.setPage(2))
    await settle()
    const push = vi.spyOn(history, 'pushState')
    load.mockClear()
    await travel('back')
    expect(screen.url.query).toEqual({ term: 'a', page: 1 })
    expect(screen.list.rows).toEqual(['a-1'])
    expect(load).toHaveBeenCalledTimes(1)
    await travel('forward')
    expect(screen.url.query).toEqual({ term: 'a', page: 2 })
    expect(load).toHaveBeenCalledTimes(2)
    expect(push).not.toHaveBeenCalled()
    push.mockRestore()
  })

  it('stops listening to the address when its scope ends', async () => {
    const load = vi.fn(answer)
    const screen = setup(load)
    act(() => screen.url.apply({ term: 'a' }))
    await settle()
    const removed = vi.spyOn(window, 'removeEventListener')
    screen.unmount()
    expect(removed).toHaveBeenCalledWith('popstate', expect.any(Function))
    removed.mockRestore()
    load.mockClear()
    await travel('back')
    expect(screen.url.query).toEqual({ term: 'a', page: 1 })
    expect(load).not.toHaveBeenCalled()
  })

  it('says whether an empty answer belongs to a filtered query', async () => {
    const screen = setup(() => Promise.resolve({ rows: [], total: 0 }))
    await settle()
    expect([screen.list.rows.length, screen.list.filtered]).toEqual([0, false])
    act(() => screen.url.apply({ term: 'nobody' }))
    await settle()
    expect([screen.list.rows.length, screen.list.filtered]).toEqual([0, true])
  })

  it('keeps the shown rows after a failed request and loads again on reload', async () => {
    const load = vi.fn(answer)
    const screen = setup(load)
    await settle()
    load.mockRejectedValueOnce(new Error('offline'))
    act(() => screen.list.toPage(2))
    await settle()
    expect(screen.list.failed).toBe(true)
    expect(screen.list.page).toBe(1)
    expect(screen.list.loading).toBe(false)
    expect(screen.list.rows).toEqual(['all-1'])
    expect(screen.list.total).toBe(6)
    expect(screen.list.shown.page).toBe(1)
    act(() => screen.list.toPage(2))
    await settle()
    expect(screen.list.failed).toBe(false)
    expect(screen.list.page).toBe(2)
    expect(screen.list.rows).toEqual(['all-2'])
  })

  it('reports a page that no longer exists', async () => {
    history.replaceState(null, '', '/?page=9')
    const screen = setup((query) => Promise.resolve({ rows: query.page > 3 ? [] : ['x'], total: 6 }))
    await settle()
    expect(screen.onPageChange).toHaveBeenCalledWith(3, true)
    expect(location.search).toBe('?page=3')
    expect(screen.list.rows).toEqual(['x'])
  })
})

describe('the example screen', () => {
  const mountApp = async () => {
    const api = createFakeApi({ delay: 0 })
    render(<App api={api} messages={en} />)
    await settle()
    return { api }
  }
  const currentPage = () => get('[aria-current="page"]').textContent
  const count = () => get('[data-test="count"]').textContent
  const pageTwo = () => all('button').find((button) => button.textContent === '2')!
  const nameFilter = () => get<HTMLInputElement>('form[role="search"] input')

  it('follows back and forward through filters and pages', async () => {
    await mountApp()
    fireEvent.change(nameFilter(), { target: { value: 'briar' } })
    fireEvent.submit(get('form[role="search"]'))
    await settle()
    expect(location.search).toBe('?q=briar')
    await travel('back')
    expect(location.search).toBe('')
    expect(count()).toBe('48 results')
    expect(nameFilter().value).toBe('')
    await travel('forward')
    expect(count()).toBe('6 results')
  })

  it('keeps the rows, the pager and the count of the last good answer when a page fails to load', async () => {
    const { api } = await mountApp()
    api.mode.value = 'fail'
    fireEvent.click(pageTwo())
    await settle()
    expect(text()).toContain(en.list.failed)
    expect(document.querySelector('[data-edit-id="p1"]')).not.toBeNull()
    expect(currentPage()).toBe('1')
    expect(count()).toBe('48 results')
    fireEvent.click(get('[data-test="retry"]'))
    await settle()
    expect(document.querySelector('[data-edit-id="p11"]')).not.toBeNull()
    expect(currentPage()).toBe('2')
  })

  it('loads the failed page again when its number is pressed again', async () => {
    const { api } = await mountApp()
    api.mode.value = 'fail'
    fireEvent.click(pageTwo())
    await settle()
    fireEvent.click(pageTwo())
    await settle()
    expect(document.querySelector('[data-edit-id="p11"]')).not.toBeNull()
  })
})
