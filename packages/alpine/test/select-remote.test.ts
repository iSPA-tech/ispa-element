import Alpine from 'alpinejs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ispaSelect } from '../src/select.ts'
import { flush, mount } from './alpine.ts'

Alpine.data('ispaSelect', ispaSelect)

type Asked = { url: URL; signal: AbortSignal; headers: Record<string, string>; answer: (body: unknown, status?: number) => Promise<void>; fail: () => Promise<void> }
let asked: Asked[] = []
beforeEach(() => {
  asked = []
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  // This server does not notice that a request was cancelled.
  vi.stubGlobal('fetch', (url: URL, { signal, headers }: { signal: AbortSignal; headers: Record<string, string> }) =>
    new Promise((resolve, reject) => {
      asked.push({
        url: new URL(url), signal, headers,
        answer: async (body, status = 200) => { resolve({ ok: status < 400, status, json: async () => body }); await flush() },
        fail: async () => { reject(new TypeError('offline')); await flush() },
      })
    }))
})
afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const people = (...names: string[]) => names.map((label, i) => ({ value: i + 1, label }))
function markup({ remote = {}, chosen = '', ...extra }: Record<string, unknown> = {}, attrs = '') {
  const config = { value: null, multiple: false, tags: false, searchable: true, allowClear: true, name: 'student', separators: [], filterProp: 'value', remote: { url: '/students?active=1', param: 'q', min: 0, wait: 0, map: {}, texts: { loading: 'Loading', error: 'Failed', short: 'Type 2' }, ...(remote as object) }, ...extra }
  return `
  <form><span x-data="ispaSelect(${JSON.stringify(config).replace(/"/g, '&quot;')})" x-modelable="model" ${attrs}>
    <span data-part="selector">
      <span data-part="tag-list"></span><template data-part="tag-template"><span data-part="tag"><span data-part="tag-label"></span></span></template>
      <span data-part="value"><span>${chosen}</span></span><span data-part="placeholder">Student</span>
      <input data-part="input" role="combobox" /><button type="button" data-part="clear"></button>
    </span><span data-part="value-text"></span>
    <div id="s" role="listbox" data-class-active="on" data-class-chosen="chosen" hidden>
      <div data-part="rows">${chosen ? `<div id="s-option-0" role="option" data-value="77" data-label="${chosen}"><span data-part="option-content">${chosen}</span></div>` : ''}</div>
      <div data-part="empty" hidden>No data</div>
      <template data-part="row-template"><div role="option"><span data-part="option-content"></span><span data-part="option-description"></span></div></template>
    </div><span role="status" data-part="live"></span>
  </span></form>`
}
async function start(options = {}, attrs = '') {
  const host = await mount(markup(options, attrs))
  const root = host.querySelector<HTMLElement>('form > span')!
  const part = (name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!
  const input = part('input') as HTMLInputElement
  return {
    root, part, input,
    key: async (key: string) => { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); input.dispatchEvent(event); await flush(); return event.defaultPrevented },
    type: async (text: string) => { input.value = text; input.dispatchEvent(new Event('input', { bubbles: true })); await flush() },
    rows: () => [...root.querySelectorAll('[role="option"]')].map((row) => row.querySelector('[data-part="option-content"]')!.textContent),
    active: () => root.querySelector('.on')?.getAttribute('data-label') ?? null,
    posted: () => [...new FormData(host.querySelector('form')!)].map(([name, value]) => `${name}=${value}`),
    note: () => (part('empty').hidden ? '' : part('empty').textContent),
  }
}

describe('ispaSelect with remote', () => {
  it('asks when the list opens, keeps the query of the address, and posts the id', async () => {
    const field = await start()
    expect(asked).toHaveLength(0)
    await field.key('ArrowDown')
    expect([asked.length, asked[0]!.url.search, asked[0]!.headers.Accept]).toEqual([1, '?active=1&q=', 'application/json'])
    expect([field.note(), field.part('live').textContent, field.input.getAttribute('aria-busy')]).toEqual(['Loading', 'Loading', 'true'])
    await asked[0]!.answer({ data: people('Ann', '<img src=x onerror=alert(1)>') })
    expect([field.rows(), field.note(), field.root.querySelector('img')]).toEqual([['Ann', '<img src=x onerror=alert(1)>'], '', null])
    await field.key('ArrowDown')
    await field.key('ArrowDown')
    await field.key('Enter')
    expect([field.posted(), field.part('value').textContent, field.root.querySelector('img')]).toEqual([['student=2'], '<img src=x onerror=alert(1)>', null])
    // The same list again: no request.
    await field.key('ArrowDown')
    expect([asked.length, field.active()]).toEqual([1, '<img src=x onerror=alert(1)>'])
  })

  it('takes no option of an older text, nor an older answer that comes last', async () => {
    const field = await start()
    await field.key('ArrowDown')
    await asked[0]!.answer(people('Ann', 'Bob'))
    await field.type('b')
    expect([field.root.hasAttribute('data-stale'), field.active()]).toEqual([true, null])
    expect(await field.key('Enter')).toBe(true)
    await field.key('ArrowDown')
    ;(field.root.querySelector('[role="option"]') as HTMLElement).click()
    expect([field.active(), field.posted()]).toEqual([null, ['student=']])
    await field.type('bo')
    expect([asked.map(({ url }) => url.searchParams.get('q')), asked[1]!.signal.aborted]).toEqual([['', 'b', 'bo'], true])
    await asked[2]!.answer([{ value: 'x', label: 'Bo' }])
    await asked[1]!.answer([{ value: 'y', label: 'Bea' }])
    expect([field.rows(), field.active(), field.root.hasAttribute('data-stale')]).toEqual([['Bo'], 'Bo', false])
    await field.key('Enter')
    expect(field.posted()).toEqual(['student=x'])
  })

  it('waits until the typing rests, and asks nothing below the least length', async () => {
    const field = await start({ remote: { wait: 60, min: 2 } })
    await field.key('ArrowDown')
    expect([asked.length, field.note()]).toEqual([0, 'Type 2'])
    await field.type('a')
    expect([asked.length, field.note()]).toEqual([0, 'Type 2'])
    field.input.value = 'an'
    field.input.dispatchEvent(new Event('input', { bubbles: true }))
    field.input.value = 'ann'
    field.input.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((done) => setTimeout(done, 100))
    expect(asked.map(({ url }) => url.searchParams.get('q'))).toEqual(['ann'])
  })

  it('keeps the label of the first value, puts it back with a reset, and can be cleared', async () => {
    const field = await start({ value: '77', chosen: 'Zoe' })
    expect([field.part('value').textContent, field.posted()]).toEqual(['Zoe', ['student=77']])
    await field.key('ArrowDown')
    await asked[0]!.answer(people('Ann'))
    await field.key('ArrowDown')
    await field.key('Enter')
    expect([field.part('value').textContent, field.posted()]).toEqual(['Ann', ['student=1']])
    field.root.closest('form')!.reset()
    await flush()
    expect([field.part('value').textContent, field.part('value-text').textContent, field.posted()]).toEqual(['Zoe', 'Zoe', ['student=77']])
    await field.key('Delete')
    expect(field.posted()).toEqual(['student='])
  })

  it('says that a request failed, and tries again', async () => {
    const field = await start()
    await field.key('ArrowDown')
    await asked[0]!.answer('<html>', 500)
    expect([field.note(), field.part('live').textContent, field.input.hasAttribute('aria-busy')]).toEqual(['Failed', 'Failed', false])
    expect(await field.key('Enter')).toBe(true)
    await asked[1]!.fail()
    field.part('empty').click()
    await flush()
    // An answer that is no list, such as a login page as JSON.
    await asked[2]!.answer({ message: 'Unauthenticated.' })
    expect(field.note()).toBe('Failed')
    await field.key('Escape')
    await field.key('ArrowDown')
    await asked[3]!.answer([])
    expect([field.note(), field.posted()]).toEqual(['No data', ['student=']])
  })

  it('adds the next page at the last option, and keeps the active one', async () => {
    const field = await start()
    await field.key('ArrowDown')
    await field.type('a')
    // Behind a proxy, and without the text: as simplePaginate() writes it.
    await asked[1]!.answer({ data: people('Ann', 'Bea'), next_page_url: 'http://internal/students?page=2' })
    await field.key('ArrowDown')
    expect([asked.length, asked[2]!.url.origin === location.origin, asked[2]!.url.search]).toEqual([3, true, '?active=1&q=a&page=2'])
    await asked[2]!.fail()
    expect([field.active(), field.note(), field.rows().length]).toEqual(['Bea', 'Failed', 2])
    await field.key('ArrowDown')
    await asked[3]!.answer({ data: [{ value: 2, label: 'Bea' }, { value: 3, label: 'Cid' }], next_page_url: null })
    expect([field.active(), field.rows(), field.note()]).toEqual(['Bea', ['Ann', 'Bea', 'Cid'], ''])
    await field.key('ArrowDown')
    expect([field.active(), asked.length]).toEqual(['Cid', 4])
  })

  it('keeps every value of a name that stands several times in the address of the next page', async () => {
    const field = await start({ remote: { url: '/s?tag=a&tag=b' } })
    await field.key('ArrowDown')
    await asked[0]!.answer({ data: people('Ann'), next_page_url: '/s?tag=a&tag=b&page=2' })
    await field.key('ArrowDown')
    expect(asked[1]!.url.search).toBe('?q=&tag=a&tag=b&page=2')
  })

  it('has its labels when the same markup starts again', async () => {
    const field = await start({ value: '77', chosen: 'Zoe' })
    const copy = field.root.closest('form')!.outerHTML
    document.body.innerHTML = ''
    const again = await mount(copy)
    expect(again.querySelector('[data-part="value"]')!.textContent).toBe('Zoe')
  })

  it('reads another shape of answer, and another address', async () => {
    const field = await start({ remote: { map: { value: 'id', label: 'profile.name', items: 'result.rows', next: 'result.next', disabled: 'gone' } } })
    await field.key('ArrowDown')
    await asked[0]!.answer({ result: { rows: [{ id: 0, profile: { name: 'Zero' } }, { id: 5, profile: {}, gone: true }], next: '?cursor=xyz' } })
    expect(field.rows()).toEqual(['Zero', '5'])
    await field.key('ArrowDown')
    await field.key('Enter')
    expect(field.posted()).toEqual(['student=0'])
    field.root.dataset.remote = '/teachers'
    await field.key('ArrowDown')
    expect(asked.at(-1)!.url.pathname).toBe('/teachers')
  })

  it('keeps tags with their labels while other options are listed', async () => {
    const field = await start({ multiple: true, value: [], name: 'student[]' })
    await field.key('ArrowDown')
    await asked[0]!.answer(people('Ann', 'Bob'))
    await field.type('b')
    await asked[1]!.answer([{ value: 2, label: 'Bob' }])
    await field.key('Enter')
    expect([field.posted(), asked.length]).toEqual([['student[]=2'], 3])
    await asked[2]!.answer(people('Ann'))
    expect([...field.root.querySelectorAll('[data-part="tag-list"] [data-part="tag-label"]')].map((one) => one.textContent)).toEqual(['Bob'])
  })

  it('asks nothing when disabled, and cancels when it goes away', async () => {
    const off = await start({ disabled: true })
    await off.key('ArrowDown')
    expect(asked).toHaveLength(0)
    const field = await start()
    await field.key('ArrowDown')
    document.body.innerHTML = ''
    await flush()
    expect(asked[0]!.signal.aborted).toBe(true)
  })
})
