import { IspaElement } from '@ispa-tech/element-vue'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import App from '../src/App.vue'
import { useListRows, useUrlQuery } from '../src/blocks/use-list-query'
import { createFakeApi } from '../src/fake-api'
import { REGISTRY } from '../src/icons'
import { en } from '../src/locales/en'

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

const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve, 5))
    await flushPromises()
  }
}
const deferred = <T>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => (resolve = done))
  return { promise, resolve }
}
/** Goes one entry back or forward and waits until the address has changed. */
const travel = async (step: 'back' | 'forward') => {
  const moved = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }))
  history[step]()
  await moved
  await settle()
}

const scopes: ReturnType<typeof effectScope>[] = []
function setup(load: (query: Query, signal: AbortSignal) => Promise<Result>) {
  const scope = effectScope()
  scopes.push(scope)
  return scope.run(() => {
    const url = useUrlQuery<Query>({ read, write, cleared: { term: '' } })
    const onPageChange = vi.fn((page: number, correction?: boolean) => (correction ? url.correctPage(page) : url.setPage(page)))
    const list = useListRows(() => url.query.value, { load, pageSize: 2, isFiltered: (query: Query) => Boolean(query.term), onPageChange })
    return { url, list, onPageChange }
  })!
}
const answer = (query: Query) => Promise.resolve({ rows: [`${query.term || 'all'}-${query.page}`], total: 6 })

enableAutoUnmount(afterEach)
afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.stop())
  document.body.innerHTML = ''
})
beforeEach(() => history.replaceState(null, '', '/'))

describe('list query composables', () => {
  it('drops the answer of an older request, also when load ignores the signal', async () => {
    const answers = [deferred<Result>(), deferred<Result>()]
    let call = 0
    const { url, list } = setup(() => answers[call++]!.promise)
    url.apply({ term: 'new' })
    await settle()
    answers[1]!.resolve({ rows: ['newer'], total: 1 })
    await settle()
    answers[0]!.resolve({ rows: ['older'], total: 1 })
    await settle()
    expect(list.rows.value).toEqual(['newer'])
  })

  it('goes to page 1 when the filters are cleared', async () => {
    history.replaceState(null, '', '/?term=a&page=3')
    const { url } = setup(answer)
    url.clear()
    await settle()
    expect(url.query.value).toEqual({ term: '', page: 1 })
    expect(location.search).toBe('')
  })

  it('adds one history entry per user change and none for an unchanged address', () => {
    const push = vi.spyOn(history, 'pushState')
    const { url } = setup(answer)
    url.apply({ term: 'a' })
    url.apply({ term: 'a' })
    url.setPage(2)
    url.clear()
    expect(push).toHaveBeenCalledTimes(3)
    push.mockRestore()
  })

  it('replaces the entry on first load, on a page correction and when asked to', () => {
    history.replaceState(null, '', '/?page=1&keep=1')
    const push = vi.spyOn(history, 'pushState')
    const { url } = setup(answer)
    expect(location.search).toBe('?keep=1')
    url.correctPage(2)
    url.apply({ term: 'typed' }, { replace: true })
    expect(location.search).toBe('?keep=1&term=typed')
    expect(push).not.toHaveBeenCalled()
    push.mockRestore()
  })

  it('restores the query on back and forward with one request each and no new entry', async () => {
    const load = vi.fn(answer)
    const { url, list } = setup(load)
    await settle()
    url.apply({ term: 'a' })
    await settle()
    url.setPage(2)
    await settle()
    const push = vi.spyOn(history, 'pushState')
    load.mockClear()
    await travel('back')
    expect(url.query.value).toEqual({ term: 'a', page: 1 })
    expect(list.rows.value).toEqual(['a-1'])
    expect(load).toHaveBeenCalledTimes(1)
    await travel('forward')
    expect(url.query.value).toEqual({ term: 'a', page: 2 })
    expect(load).toHaveBeenCalledTimes(2)
    expect(push).not.toHaveBeenCalled()
    push.mockRestore()
  })

  it('stops listening to the address when its scope ends', async () => {
    const load = vi.fn(answer)
    const { url } = setup(load)
    url.apply({ term: 'a' })
    await settle()
    scopes.splice(0).forEach((scope) => scope.stop())
    load.mockClear()
    await travel('back')
    expect(url.query.value).toEqual({ term: 'a', page: 1 })
    expect(load).not.toHaveBeenCalled()
  })

  it('says whether an empty answer belongs to a filtered query', async () => {
    const { url, list } = setup(() => Promise.resolve({ rows: [], total: 0 }))
    await settle()
    expect([list.rows.value.length, list.filtered.value]).toEqual([0, false])
    url.apply({ term: 'nobody' })
    await settle()
    expect([list.rows.value.length, list.filtered.value]).toEqual([0, true])
  })

  it('keeps the shown rows after a failed request and loads again on reload', async () => {
    const load = vi.fn(answer)
    const { url, list } = setup(load)
    await settle()
    load.mockRejectedValueOnce(new Error('offline'))
    list.toPage(2)
    await settle()
    expect(list.failed.value).toBe(true)
    expect(list.page.value).toBe(1)
    expect(list.loading.value).toBe(false)
    expect(list.rows.value).toEqual(['all-1'])
    expect(list.total.value).toBe(6)
    expect(list.shown.value.page).toBe(1)
    list.toPage(2)
    await settle()
    expect(list.failed.value).toBe(false)
    expect(list.page.value).toBe(2)
    expect(list.rows.value).toEqual(['all-2'])
  })

  it('reports a page that no longer exists', async () => {
    history.replaceState(null, '', '/?page=9')
    const { list, onPageChange } = setup((query) => Promise.resolve({ rows: query.page > 3 ? [] : ['x'], total: 6 }))
    await settle()
    expect(onPageChange).toHaveBeenCalledWith(3, true)
    expect(location.search).toBe('?page=3')
    expect(list.rows.value).toEqual(['x'])
  })
})

describe('the example screen', () => {
  const global = { plugins: [[IspaElement, { icons: REGISTRY }] as [typeof IspaElement, object]] }
  const mountApp = async () => {
    const api = createFakeApi({ delay: 0 })
    const wrapper = mount(App, { global, props: { api, messages: en }, attachTo: document.body })
    await settle()
    return { api, wrapper }
  }
  const currentPage = (wrapper: Awaited<ReturnType<typeof mountApp>>['wrapper']) => wrapper.get('[aria-current="page"]').text()

  it('follows back and forward through filters and pages', async () => {
    const { wrapper } = await mountApp()
    await wrapper.get('form[role="search"] input').setValue('briar')
    await wrapper.get('form[role="search"]').trigger('submit')
    await settle()
    expect(location.search).toBe('?q=briar')
    await travel('back')
    expect(location.search).toBe('')
    expect(wrapper.get('[data-test="count"]').text()).toBe('48 results')
    expect(wrapper.get<HTMLInputElement>('form[role="search"] input').element.value).toBe('')
    await travel('forward')
    expect(wrapper.get('[data-test="count"]').text()).toBe('6 results')
  })

  it('keeps the rows, the pager and the count of the last good answer when a page fails to load', async () => {
    const { api, wrapper } = await mountApp()
    api.mode.value = 'fail'
    await wrapper.findAll('button').find((button) => button.text() === '2')!.trigger('click')
    await settle()
    expect(wrapper.text()).toContain(en.list.failed)
    expect(wrapper.find('[data-edit-id="p1"]').exists()).toBe(true)
    expect(currentPage(wrapper)).toBe('1')
    expect(wrapper.get('[data-test="count"]').text()).toBe('48 results')
    await wrapper.get('[data-test="retry"]').trigger('click')
    await settle()
    expect(wrapper.find('[data-edit-id="p11"]').exists()).toBe(true)
    expect(currentPage(wrapper)).toBe('2')
  })

  it('loads the failed page again when its number is pressed again', async () => {
    const { api, wrapper } = await mountApp()
    const pageTwo = () => wrapper.findAll('button').find((button) => button.text() === '2')!
    api.mode.value = 'fail'
    await pageTwo().trigger('click')
    await settle()
    await pageTwo().trigger('click')
    await settle()
    expect(wrapper.find('[data-edit-id="p11"]').exists()).toBe(true)
  })
})
