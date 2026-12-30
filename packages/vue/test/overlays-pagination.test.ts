import { nextTick } from 'vue'
import { pageWindow } from '@ispa-tech/element-core'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import IPagination from '../src/components/i-pagination.vue'
import { IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountPg(props: Record<string, unknown> = {}, options: Record<string, unknown> = {}) {
  const w = mount(IPagination, { props, attachTo: document.body, global: { plugins: [[IspaElement, options]] } })
  wrappers.push(w)
  return w
}
/** The visible list as text: numbers and "..." for a jump. */
const list = (w: ReturnType<typeof mountPg>) => w.findAll('[data-part="item"],[data-part="jump-prev"],[data-part="jump-next"]').map((el) => (el.attributes('data-part') === 'item' ? el.text() : '...')).join(' ')

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

describe('pageWindow', () => {
  it('pagination ellipsis windows for current 1, 6 and last', () => {
    const show = (c: number, all: number, less = false) => pageWindow(c, all, less).map((e) => (e === 'prev' || e === 'next' ? '...' : e)).join(' ')
    expect(show(1, 20)).toBe('1 2 3 4 5 ... 20')
    expect(show(6, 20)).toBe('1 ... 4 5 6 7 8 ... 20')
    expect(show(20, 20)).toBe('1 ... 16 17 18 19 20')
    // The windows next to the ends have no jump on that side.
    expect(show(3, 20)).toBe('1 2 3 4 5 ... 20')
    expect(show(4, 20)).toBe('1 2 3 4 5 6 ... 20')
    expect(show(17, 20)).toBe('1 ... 15 16 17 18 19 20')
    expect(show(7, 7)).toBe('1 2 3 4 5 6 7')
    expect(show(1, 0)).toBe('')
  })

  it('showLessItems windows', () => {
    const show = (c: number, all: number) => pageWindow(c, all, true).map((e) => (e === 'prev' || e === 'next' ? '...' : e)).join(' ')
    expect(show(1, 20)).toBe('1 2 3 ... 20')
    expect(show(6, 20)).toBe('1 ... 5 6 7 ... 20')
    expect(show(20, 20)).toBe('1 ... 18 19 20')
    expect(show(3, 5)).toBe('1 2 3 4 5')
  })
})

describe('IPagination', () => {
  it('pagination emits change(page,size)', async () => {
    const w = mountPg({ modelValue: 1, total: 95, pageSize: 10 })
    expect(list(w)).toBe('1 2 3 4 5 ... 10')
    await w.get('[data-page="3"]').trigger('click')
    expect(w.emitted('change')).toEqual([[3, 10]])
    expect(w.emitted('update:modelValue')).toEqual([[3]])
    // The current page emits nothing.
    await w.get('[data-page="1"]').trigger('click')
    expect(w.emitted('change')).toHaveLength(1)
    // Next goes one forward; prev is disabled on the first page.
    expect(w.get('[data-part="prev"]').attributes('disabled')).toBeDefined()
    await w.get('[data-part="next"]').trigger('click')
    expect(w.emitted('change')![1]).toEqual([2, 10])
  })

  it('marks the current page and jumps by five, or three with showLessItems', async () => {
    const w = mountPg({ modelValue: 8, total: 300, pageSize: 10 })
    expect(w.get('[data-page="8"]').attributes('aria-current')).toBe('page')
    expect(w.findAll('[aria-current="page"]')).toHaveLength(1)
    expect(w.get('[data-part="jump-next"]').attributes('title')).toBe('Next 5 Pages')
    await w.get('[data-part="jump-next"]').trigger('click')
    expect(w.emitted('change')![0]).toEqual([13, 10])
    await w.get('[data-part="jump-prev"]').trigger('click')
    expect(w.emitted('change')![1]).toEqual([3, 10])
    const less = mountPg({ modelValue: 8, total: 300, pageSize: 10, showLessItems: true })
    expect(less.get('[data-part="jump-prev"]').attributes('title')).toBe('Previous 3 Pages')
    await less.get('[data-part="jump-next"]').trigger('click')
    expect(less.emitted('change')![0]).toEqual([11, 10])
    // The jump stops at the ends.
    const end = mountPg({ modelValue: 25, total: 300, pageSize: 10 })
    await end.get('[data-part="jump-next"]').trigger('click')
    expect(end.emitted('change')![0]).toEqual([30, 10])
  })

  it('works without v-model, keeping its own page', async () => {
    const w = mountPg({ total: 50, pageSize: 10 })
    await w.get('[data-page="4"]').trigger('click')
    await flushPromises()
    expect(w.get('[data-page="4"]').attributes('aria-current')).toBe('page')
  })

  it('page size change keeps the first visible item on screen, and emits in order', async () => {
    const order: string[] = []
    const w = mountPg({
      modelValue: 9,
      total: 95,
      pageSize: 10,
      showSizeChanger: true,
      'onUpdate:pageSize': (s: number) => order.push(`size ${s}`),
      'onUpdate:modelValue': (p: number) => order.push(`page ${p}`),
      onShowSizeChange: (p: number, s: number) => order.push(`showSizeChange ${p} ${s}`),
      onChange: (p: number, s: number) => order.push(`change ${p} ${s}`),
    })
    const select = w.findComponent({ name: 'ISelect' })
    expect(select.exists()).toBe(true)
    select.vm.$emit('update:modelValue', 50)
    await flushPromises()
    // 95 items at 50 per page: two pages, so page 9 becomes 2.
    expect(order).toEqual(['size 50', 'page 2', 'showSizeChange 2 50', 'change 2 50'])
    order.length = 0
    // The page stays when it still exists.
    const w2 = mountPg({ modelValue: 2, total: 95, pageSize: 10, showSizeChanger: true, 'onUpdate:modelValue': (p: number) => order.push(`page ${p}`), onChange: (p: number, s: number) => order.push(`change ${p} ${s}`) })
    w2.findComponent({ name: 'ISelect' }).vm.$emit('update:modelValue', 20)
    await flushPromises()
    // Page 2 of 10 starts at item 11, which is on page 1 of 20.
    expect(order).toEqual(['page 1', 'change 1 20'])
  })

  it('keeps the number of the page with `keepOnResize="page"`', async () => {
    const resize = async (keepOnResize: 'item' | 'page' | undefined, to: number) => {
      const w = mountPg({ modelValue: 5, total: 95, pageSize: 10, keepOnResize })
      w.findComponent({ name: 'ISelect' }).vm.$emit('update:modelValue', to)
      await flushPromises()
      return w.emitted('change')
    }
    expect(await resize(undefined, 20)).toEqual([[3, 20]])
    expect(await resize('page', 20)).toEqual([[5, 20]])
    expect(await resize('page', 50)).toEqual([[2, 50]])
  })

  it.each(['item', 'page'] as const)('never goes past the end and reports a new size once with `keepOnResize="%s"`', async (keepOnResize) => {
    // The last page, a total that shrank under the page, and no items at all.
    for (const [modelValue, total, to, page] of [[10, 95, 20, 5], [9, 12, 20, 1], [5, 0, 20, 1]] as const) {
      const w = mountPg({ modelValue, total, pageSize: 10, showSizeChanger: true, keepOnResize })
      w.findComponent({ name: 'ISelect' }).vm.$emit('update:modelValue', to)
      await flushPromises()
      expect(w.emitted('change'), `${modelValue} of ${total}`).toEqual([[page, to]])
      expect(w.emitted('showSizeChange')).toEqual([[page, to]])
      expect(w.emitted('update:pageSize')).toEqual([[to]])
    }
  })

  it('reports nothing for the size that is already on', async () => {
    const w = mountPg({ modelValue: 5, total: 95, pageSize: 10 })
    w.findComponent({ name: 'ISelect' }).vm.$emit('update:modelValue', 10)
    await flushPromises()
    expect(w.emitted('change')).toBeUndefined()
  })

  it('size changer is shown above 50 items by default, and by showSizeChanger', () => {
    expect(mountPg({ modelValue: 1, total: 50 }).findComponent({ name: 'ISelect' }).exists()).toBe(false)
    expect(mountPg({ modelValue: 1, total: 51 }).findComponent({ name: 'ISelect' }).exists()).toBe(true)
    expect(mountPg({ modelValue: 1, total: 500, showSizeChanger: false }).findComponent({ name: 'ISelect' }).exists()).toBe(false)
    expect(mountPg({ modelValue: 1, total: 10, showSizeChanger: true }).findComponent({ name: 'ISelect' }).exists()).toBe(true)
  })

  it('size changer options read "N / page" and include an odd page size', async () => {
    const w = mountPg({ modelValue: 1, total: 100, pageSize: 15, showSizeChanger: true, pageSizeOptions: ['10', '20'] })
    const select = w.findComponent({ name: 'ISelect' })
    expect(select.props('options')).toEqual([
      { value: 10, label: '10 / page' },
      { value: 15, label: '15 / page' },
      { value: 20, label: '20 / page' },
    ])
    expect(select.props('modelValue')).toBe(15)
  })

  it('showTotal gets the total and the range', () => {
    const showTotal = vi.fn((total: number, range: [number, number]) => `${range[0]}-${range[1]} of ${total}`)
    const w = mountPg({ modelValue: 3, total: 45, pageSize: 20, showTotal })
    expect(showTotal).toHaveBeenCalledWith(45, [41, 45])
    expect(w.get('[data-part="total"]').text()).toBe('41-45 of 45')
    expect(mountPg({ modelValue: 1, total: 0, showTotal }).get('[data-part="total"]').text()).toBe('0-0 of 0')
  })

  it('size classes: base is 32px and xs is 24px', () => {
    const base = mountPg({ modelValue: 1, total: 30 })
    const xs = mountPg({ modelValue: 1, total: 30, size: 'xs' })
    expect(base.get('[data-part="item"]').classes()).toEqual(expect.arrayContaining(['h-(--control-h)', 'min-w-8', 'rounded-md']))
    expect(xs.get('[data-part="item"]').classes()).toEqual(expect.arrayContaining(['h-6', 'min-w-6']))
  })

  it('xs is 32px on a touch device: buttons, step arrows and the page size select', () => {
    const xs = mountPg({ modelValue: 1, total: 300, size: 'xs' })
    for (const part of ['prev', 'item', 'next']) expect(xs.get(`[data-part="${part}"]`).classes()).toEqual(expect.arrayContaining(['pointer-coarse:h-8', 'pointer-coarse:min-w-8']))
    expect(xs.get('[data-part="size-changer"] [data-size]').classes()).toContain('pointer-coarse:min-h-8')
    const base = mountPg({ modelValue: 1, total: 300 })
    expect(base.get('[data-part="size-changer"] [data-size]').classes()).not.toContain('pointer-coarse:min-h-8')
  })

  it('simple mode shows the input, commits on Enter and clamps', async () => {
    const w = mountPg({ modelValue: 2, total: 50, pageSize: 10, simple: true })
    const input = w.get('input')
    expect((input.element as HTMLInputElement).value).toBe('2')
    expect(w.text()).toContain('/ 5')
    await input.setValue('99')
    await input.trigger('keydown', { key: 'Enter' })
    expect(w.emitted('change')![0]).toEqual([5, 10])
    await w.get('[data-part="prev"]').trigger('click')
    expect(w.emitted('change')![1]).toEqual([1, 10])
  })

  it('disabled pagination emits nothing', async () => {
    const w = mountPg({ modelValue: 1, total: 50, disabled: true })
    await w.get('[data-page="2"]').trigger('click')
    expect(w.emitted('change')).toBeUndefined()
  })

  it('strings come from the plugin t', () => {
    const t = (key: string, fallback: string) => (key === 'ispa.pagination.next' ? 'Trang sau' : fallback)
    const w = mountPg({ modelValue: 1, total: 30 }, { t })
    expect(w.get('[data-part="next"]').attributes('title')).toBe('Trang sau')
    expect(w.get('nav').attributes('aria-label')).toBe('Pagination')
  })

  it('matches the pagination contract', () => expectContract(IPagination, 'pagination'))

  it('v-model keeps the page in sync', async () => {
    const page = ref(1)
    const w = mount({ components: { IPagination }, setup: () => ({ page }), template: `<IPagination v-model="page" :total="100" />` }, { attachTo: document.body })
    wrappers.push(w)
    await w.get('[data-page="2"]').trigger('click')
    expect(page.value).toBe(2)
  })

  it('shows the last page for a page past the end, and the real page after a typed one', async () => {
    const past = mountPg({ modelValue: 5, total: 20, pageSize: 10 })
    expect(past.get('[aria-current="page"]').text()).toBe('2')
    expect(past.emitted()).not.toHaveProperty('update:modelValue')
    await past.get('[data-part="prev"]').trigger('click')
    expect(past.emitted('update:modelValue')).toEqual([[1]])

    const simple = mountPg({ total: 30, pageSize: 10, simple: true })
    const field = simple.get<HTMLInputElement>('[data-part="simple"] input')
    const type = async (text: string) => {
      await field.setValue(text)
      await field.trigger('keydown', { key: 'Enter' })
      return field.element.value
    }
    expect(await type('0')).toBe('1')
    expect(await type('99')).toBe('3')
    expect(await type('99')).toBe('3')
    expect(await type('x')).toBe('3')
  })

  it('takes the simple form when the page buttons do not fit their place', async () => {
    let resized = () => {}
    vi.stubGlobal('ResizeObserver', class { constructor(fn: () => void) { resized = fn } observe() {} disconnect() {} })
    const parent = document.createElement('div')
    let width = 288
    Object.defineProperty(parent, 'clientWidth', { get: () => width })
    document.body.append(parent)
    const w = mount(IPagination, { props: { total: 500, modelValue: 5 }, attachTo: parent.appendChild(document.createElement('div')).parentElement!, global: { plugins: [IspaElement] } })
    const host = w.element.parentElement as HTMLElement
    if (host !== parent) Object.defineProperty(host, 'clientWidth', { get: () => width })
    resized()
    await nextTick()
    expect(w.find('[data-part="simple"]').exists()).toBe(true)
    width = 700
    resized()
    await nextTick()
    expect(w.find('[data-part="simple"]').exists()).toBe(false)
    w.unmount()
    parent.remove()
    vi.unstubAllGlobals()
  })

  // jsdom has no layout: the room, the width of each entry (32) and of the total text are given.
  async function measured(props: Record<string, unknown>, width: number, { coarse = false, text = 100 } = {}) {
    let resized = () => {}
    vi.stubGlobal('ResizeObserver', class { constructor(fn: () => void) { resized = fn } observe() {} disconnect() {} })
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: coarse && query === '(pointer: coarse)', addEventListener() {}, removeEventListener() {} }))
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(32)
    const range = { selectNodeContents() {}, getBoundingClientRect: () => ({ width: text }) }
    vi.spyOn(document, 'createRange').mockReturnValue(range as unknown as Range)
    const host = document.body.appendChild(document.createElement('div'))
    Object.defineProperty(host, 'clientWidth', { get: () => width })
    const w = mount(IPagination, { props, attachTo: host.appendChild(document.createElement('div')), global: { plugins: [IspaElement] } })
    Object.defineProperty(w.element.parentElement!, 'clientWidth', { configurable: true, get: () => width })
    resized()
    await flushPromises()
    const done = () => { w.unmount(); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals() }
    return { w, done }
  }

  it('counts 32px buttons for xs on a touch device before it takes the simple form', async () => {
    // Nine slots and two arrows: 344px with a mouse, 432px on touch.
    for (const [coarse, simple] of [[false, false], [true, true]] as const) {
      const { w, done } = await measured({ total: 500, modelValue: 6, size: 'xs' }, 358, { coarse })
      expect(w.find('[data-part="simple"]').exists()).toBe(simple)
      done()
    }
  })

  it('gives the total a line of its own only when it does not fit beside previous, the pages and next', async () => {
    const showTotal = () => '1-10 of 30'
    // Five entries of 32px and four gaps of 8px: 192px, then 8px and 100px of text.
    for (const [width, own] of [[299, true], [300, false]] as const) {
      const { w, done } = await measured({ total: 30, modelValue: 2, showTotal }, width)
      expect(w.get('[data-part="total"]').classes().includes('basis-full')).toBe(own)
      done()
    }
  })
})
