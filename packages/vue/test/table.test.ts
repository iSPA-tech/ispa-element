import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { IEmpty, IPagination, ITable } from '../src/index.ts'
import { expectContract } from './contract.ts'

type Rec = { uuid: string; name: string; qty: number; meta?: { city: string } }
const records = (from: number, count: number): Rec[] =>
  Array.from({ length: count }, (_, i) => ({ uuid: `u${from + i}`, name: `Item ${from + i}`, qty: (from + i) * 3 % 7, meta: { city: `C${from + i}` } }))
const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name', width: 120, fixed: 'left' as const },
  { title: 'City', dataIndex: ['meta', 'city'], key: 'city', width: 100 },
  { title: 'Qty', dataIndex: 'qty', key: 'qty', sorter: true, align: 'right' as const },
]

const wrappers: Array<{ unmount(): void }> = []
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})
function mountTable(template: string, setup: () => Record<string, unknown>) {
  const w = mount({ components: { ITable }, setup, template }, { attachTo: document.body })
  wrappers.push(w)
  return w
}
const bodyRows = () => [...document.querySelectorAll('[data-part="row"]')]
const cellTexts = (col: number) => bodyRows().map((row) => row.querySelectorAll('[data-part="td"]')[col]!.textContent!.trim())

describe('ITable', () => {
  it('table matches its contract', () => {
    expectContract(ITable, 'table')
  })

  it('hands `keepOnResize` of its pagination on, and reports a new size once', async () => {
    const resize = async (pagination: Record<string, unknown>) => {
      const onChange = vi.fn()
      const w = mountTable(`<ITable :columns="columns" :data-source="data" row-key="uuid" :pagination="pagination" @change="onChange" />`, () => ({ columns, data: records(1, 95), pagination: { defaultCurrent: 5, ...pagination }, onChange }))
      w.findComponent(IPagination).findComponent({ name: 'ISelect' }).vm.$emit('update:modelValue', 20)
      await flushPromises()
      expect(onChange).toHaveBeenCalledTimes(1)
      const { current, pageSize } = onChange.mock.calls[0]![0]
      return [current, pageSize]
    }
    expect(await resize({})).toEqual([3, 20])
    expect(await resize({ keepOnResize: 'item' })).toEqual([3, 20])
    expect(await resize({ keepOnResize: 'page' })).toEqual([5, 20])
  })

  it('selection across pages', async () => {
    // rowKey as a function, server pagination: the page loads the next page on change.
    const page = ref(1)
    const data = ref(records(1, 5))
    const chosen = ref<Array<string | number>>([])
    const seenRows: unknown[][] = []
    const onChange = (keys: Array<string | number>, rows: unknown[]) => {
      chosen.value = keys
      seenRows.push(rows)
    }
    mountTable(
      `<ITable :columns="columns" :data-source="data" :row-key="(r) => 'k-' + r.uuid"
        :pagination="{ current: page, pageSize: 5, total: 12 }"
        :row-selection="{ selectedRowKeys: chosen, onChange, getCheckboxProps: (r) => ({ disabled: r.uuid === 'u3' }) }"
        @change="(p) => { page = p.current; data = makePage(p.current) }" />`,
      () => ({ columns, data, page, chosen, onChange, makePage: (n: number) => records((n - 1) * 5 + 1, n === 3 ? 2 : 5) }),
    )
    const box = (row: number) => bodyRows()[row]!.querySelector<HTMLInputElement>('input[type="checkbox"]')!
    box(0).click()
    await nextTick()
    expect(chosen.value).toEqual(['k-u1'])
    // The header box selects the enabled rows of the page; the disabled row stays out.
    document.querySelector<HTMLInputElement>('[data-part="selection"] input')!.click()
    await nextTick()
    expect(chosen.value).toEqual(['k-u1', 'k-u2', 'k-u4', 'k-u5'])
    expect(bodyRows()[0]!.getAttribute('aria-selected')).toBe('true')

    // Next page: the keys of page 1 survive, and a row chosen there is added to them.
    document.querySelector<HTMLElement>('[aria-label="Next Page"], [data-part="next"]')!.click()
    await flushPromises()
    expect(page.value).toBe(2)
    expect(cellTexts(0)[0]).toBe('Item 6')
    box(1).click()
    await nextTick()
    expect(chosen.value).toEqual(['k-u1', 'k-u2', 'k-u4', 'k-u5', 'k-u7'])
    // Rows of both pages are reported.
    expect((seenRows.at(-1) as Rec[]).map((r) => r.uuid)).toEqual(['u1', 'u2', 'u4', 'u5', 'u7'])
    // Unchecking the page header removes only this page's keys.
    document.querySelector<HTMLInputElement>('[data-part="selection"] input')!.click()
    await nextTick()
    document.querySelector<HTMLInputElement>('[data-part="selection"] input')!.click()
    await nextTick()
    expect(chosen.value).toEqual(['k-u1', 'k-u2', 'k-u4', 'k-u5'])
  })

  it('change event shape', async () => {
    const onChange = vi.fn()
    const onPage = vi.fn()
    mountTable(
      `<ITable :columns="columns" :data-source="data" row-key="uuid" :pagination="{ pageSize: 5, onChange: onPage }" @change="onChange" />`,
      () => ({ columns, data: records(1, 12), onChange, onPage }),
    )
    document.querySelector<HTMLElement>('[aria-label="Next Page"], [data-part="next"]')!.click()
    await nextTick()
    expect(onPage).toHaveBeenCalledWith(2, 5)
    const [pagination, filters, sorter, extra] = onChange.mock.calls[0]!
    expect(pagination).toMatchObject({ current: 2, pageSize: 5, total: 12 })
    expect(filters).toEqual({})
    expect(sorter).toEqual({ column: undefined, columnKey: undefined, field: undefined, order: undefined })
    expect(extra.action).toBe('paginate')
    // Local pagination: the second page is cut from the records.
    expect(cellTexts(0)).toEqual(['Item 6', 'Item 7', 'Item 8', 'Item 9', 'Item 10'])

    document.querySelectorAll<HTMLElement>('[data-part="th"]')[2]!.click()
    await nextTick()
    const [, , sorted, sortExtra] = onChange.mock.calls[1]!
    expect(sorted).toEqual({ column: columns[2], columnKey: 'qty', field: 'qty', order: 'ascend' })
    expect(sortExtra.action).toBe('sort')
  })

  it('server sort does not sort locally', async () => {
    const order = ref<string | null>(null)
    const onChange = vi.fn((_p, _f, sorter: { order?: string }) => (order.value = sorter.order ?? null))
    const data = records(1, 4)
    mountTable(
      `<ITable :columns="cols" :data-source="data" row-key="uuid" :pagination="false" @change="onChange" />`,
      () => ({ cols: columns.map((c) => (c.key === 'qty' ? { ...c, sortOrder: order.value } : c)), data, onChange, order }),
    )
    const before = cellTexts(2)
    document.querySelectorAll<HTMLElement>('[data-part="th"]')[2]!.click()
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(order.value).toBe('ascend')
    // sorter: true, so the rows keep the server's order.
    expect(cellTexts(2)).toEqual(before)

    // A compare function sorts locally.
    wrappers.splice(0).forEach((w) => w.unmount())
    mountTable(
      `<ITable :columns="[{ title: 'Qty', dataIndex: 'qty', key: 'qty', sorter: (a, b) => a.qty - b.qty }]" :data-source="data" row-key="uuid" :pagination="false" />`,
      () => ({ data }),
    )
    document.querySelector<HTMLElement>('[data-part="th"]')!.click()
    await nextTick()
    expect(cellTexts(0)).toEqual([...data].map((r) => r.qty).sort((a, b) => a - b).map(String))
  })

  it('fixed columns stay on scroll', async () => {
    mountTable(
      `<ITable :columns="cols" :data-source="data" row-key="uuid" :scroll="{ x: 900 }" :pagination="false" />`,
      () => ({
        cols: [
          { title: 'A', dataIndex: 'name', key: 'a', width: 120, fixed: 'left' },
          { title: 'B', dataIndex: 'qty', key: 'b', width: 80, fixed: 'left' },
          { title: 'C', dataIndex: 'uuid', key: 'c', width: 400 },
          { title: 'D', dataIndex: 'uuid', key: 'd', width: 90, fixed: 'right' },
        ],
        data: records(1, 3),
      }),
    )
    await nextTick()
    const heads = [...document.querySelectorAll<HTMLElement>('[data-part="th"]')]
    // Sticky cells with their offsets: the second left column starts after the first one's width.
    expect(heads[0]!.className).toContain('sticky')
    expect(heads[0]!.style.getPropertyValue('left')).toBe('0px')
    expect(heads[1]!.style.getPropertyValue('left')).toBe('120px')
    expect(heads[1]!.style.getPropertyPriority('left')).toBe('important')
    expect(heads[3]!.style.getPropertyValue('right')).toBe('0px')
    expect(heads[2]!.className).not.toContain('sticky')
    const body = bodyRows()[0]!.querySelectorAll<HTMLElement>('[data-part="td"]')
    expect(body[1]!.style.getPropertyValue('left')).toBe('120px')
    expect(body[1]!.className).toContain('bg-surface')
    // The table is as wide as scroll.x and scrolls inside its box.
    expect(document.querySelector<HTMLElement>('table')!.style.getPropertyValue('width')).toBe('900px')
    expect(document.querySelector('[data-part="scroll"]')!.className).toContain('overflow-x-auto')

    // A control that gets the focus is scrolled clear of the fixed columns.
    const padded = document.querySelector<HTMLElement>('[data-part="scroll"]')!.style
    expect([padded.getPropertyValue('--i-table-fixed-left'), padded.getPropertyValue('--i-table-fixed-right')]).toEqual(['200px', '90px'])
    expect(document.querySelector('[data-part="scroll"]')!.className).toMatch(/scroll-pl-\(--i-table-fixed-left\).*scroll-pr-\(--i-table-fixed-right\)/)

    // Scrolled: the shadow shows on the last left column.
    const scroller = document.querySelector<HTMLElement>('[data-part="scroll"]')!
    Object.defineProperty(scroller, 'scrollLeft', { value: 40, configurable: true })
    scroller.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(heads[1]!.className).toContain('after:shadow-')
    expect(heads[0]!.className).not.toContain('after:shadow-')
  })

  it('bodyCell slot receives record', async () => {
    const seen: unknown[] = []
    mountTable(
      `<ITable :columns="columns" :data-source="data" row-key="uuid" :pagination="false">
        <template #bodyCell="{ column, record, index, text }">
          <template v-if="column.key === 'name'"><a :href="'/items/' + record.uuid" :data-index="index" :data-text="text">{{ record.name }}!</a>{{ track(record) }}</template>
        </template>
      </ITable>`,
      () => ({ columns, data: records(1, 2), track: (r: unknown) => (seen.push(r), '') }),
    )
    const link = document.querySelector('a')!
    expect(link.getAttribute('href')).toBe('/items/u1')
    expect(link.dataset.index).toBe('0')
    expect(link.dataset.text).toBe('Item 1')
    expect(seen[0]).toMatchObject({ uuid: 'u1' })
    // Columns the slot leaves empty show the value at dataIndex, a path included.
    expect(cellTexts(1)).toEqual(['C1', 'C2'])
    expect(cellTexts(0)).toEqual(['Item 1!', 'Item 2!'])
  })

  it('header groups span their columns', () => {
    const grouped = [
      { key: 'name', title: 'Name', dataIndex: 'name' },
      { key: 'use', title: 'Use for', children: [{ key: 'web', title: 'Web', dataIndex: 'web' }, { key: 'app', title: 'App', dataIndex: 'app' }] },
    ]
    mountTable(`<ITable :columns="grouped" :data-source="[{ key: 1, name: 'English', web: 'yes', app: 'no' }]" :row-selection="{}" />`, () => ({ grouped }))
    const rows = [...document.querySelectorAll('thead tr')]
    expect(rows.length).toBe(2)
    const top = [...rows[0]!.children].map((th) => [th.textContent!.trim(), th.getAttribute('colspan'), th.getAttribute('rowspan')])
    expect(top).toEqual([['', null, '2'], ['Name', null, '2'], ['Use for', '2', null]])
    expect([...rows[1]!.children].map((th) => th.textContent!.trim())).toEqual(['Web', 'App'])
    // The body draws the leaves.
    expect([...document.querySelectorAll('tbody tr[data-part="row"] td[data-part="td"]')].map((td) => td.textContent!.trim())).toEqual(['English', 'yes', 'no'])
  })

  it('empty state uses i-empty', async () => {
    const w = mountTable(`<ITable :columns="columns" :data-source="[]" row-key="uuid" />`, () => ({ columns }))
    const empty = w.findComponent(IEmpty)
    expect(empty.exists()).toBe(true)
    expect(empty.props('simple')).toBe(true)
    // The empty table: 32px above and below the 70px simple empty.
    expect(empty.classes()).toContain('my-8')
    expect(document.querySelector('[data-part="empty"]')!.getAttribute('colspan')).toBe('3')
    // No pagination with nothing to page.
    expect(document.querySelector('nav')).toBeNull()

    wrappers.splice(0).forEach((x) => x.unmount())
    mountTable(`<ITable :columns="columns" :data-source="[]" :locale="{ emptyText: 'No stock yet' }" />`, () => ({ columns }))
    expect(document.querySelector('[data-part="empty"]')!.textContent!.trim()).toBe('No stock yet')
    wrappers.splice(0).forEach((x) => x.unmount())
    // Sideways scroll: the box takes the cell padding back and pads 16px, so only a smaller table grows.
    mountTable(`<ITable :columns="columns" :data-source="[]" :scroll="{ x: 900 }" size="small" :locale="{ emptyText: 'No stock yet' }" />`, () => ({ columns }))
    expect((document.querySelector('[data-part="empty"] > div') as HTMLElement).className).toBe('-m-2 p-4')
    wrappers.splice(0).forEach((x) => x.unmount())
    // The line height is a ratio, so an 11px tag in a cell keeps a 17px line, not 22px.
    mountTable(`<ITable :columns="columns" :data-source="[]" />`, () => ({ columns }))
    expect(document.querySelector('[data-part="container"]')!.className).toContain('text-sm/[1.5714285714285714]')
    wrappers.splice(0).forEach((x) => x.unmount())
    // A total of 0 counts the records, so their page shows.
    mountTable(`<ITable :columns="columns" :data-source="[{ key: 1 }, { key: 2 }]" :pagination="{ total: 0, current: 1, pageSize: 10 }" />`, () => ({ columns }))
    expect(document.querySelector('nav')).not.toBeNull()
    wrappers.splice(0).forEach((x) => x.unmount())
    mountTable(`<ITable :columns="columns" :data-source="[]" :scroll="{ x: 'max-content' }" />`, () => ({ columns }))
    // A max-content table is never narrower than its box.
    const table = document.querySelector('table') as HTMLElement
    expect([table.style.width, table.style.minWidth]).toEqual(['max-content', '100%'])
    wrappers.splice(0).forEach((x) => x.unmount())
    mountTable(`<ITable :columns="columns" :data-source="[]"><template #emptyText><b id="own">Own</b></template></ITable>`, () => ({ columns }))
    expect(document.getElementById('own')).not.toBeNull()
  })

  it('keyboard header sort', async () => {
    const onChange = vi.fn()
    mountTable(
      `<ITable :columns="[{ title: 'Qty', dataIndex: 'qty', key: 'qty', sorter: (a, b) => a.qty - b.qty }, { title: 'Name', dataIndex: 'name', key: 'name' }]" :data-source="data" row-key="uuid" :pagination="false" @change="onChange" />`,
      () => ({ data: records(1, 5), onChange }),
    )
    const [qty, name] = [...document.querySelectorAll<HTMLElement>('[data-part="th"]')]
    // A real button sorts; the header says it can sort before it does.
    const button = qty!.querySelector<HTMLButtonElement>('button[type="button"]')!
    expect(qty!.getAttribute('aria-sort')).toBe('none')
    expect(document.getElementById(button.getAttribute('aria-labelledby')!)!.textContent).toBe('Qty')
    expect(name!.querySelector('button')).toBeNull()
    expect(name!.hasAttribute('aria-sort')).toBe(false)
    const press = async () => {
      button.click()
      await nextTick()
    }
    await press()
    expect(qty!.getAttribute('aria-sort')).toBe('ascending')
    await press()
    expect(qty!.getAttribute('aria-sort')).toBe('descending')
    expect(cellTexts(0).map(Number)).toEqual([...cellTexts(0).map(Number)].sort((a, b) => b - a))
    await press()
    expect(qty!.getAttribute('aria-sort')).toBe('none')
    expect(onChange.mock.calls.map((c) => c[2].order)).toEqual(['ascend', 'descend', undefined])
  })

  it('expanded rows, tree rows, row class, custom row and sizes', async () => {
    const clicked = vi.fn()
    mountTable(
      `<ITable :columns="[{ title: 'Name', dataIndex: 'name', key: 'name' }]" :data-source="data" row-key="uuid" size="small" :pagination="false"
        :row-class-name="(r) => r.uuid === 'u1' ? 'is-first' : ''" :custom-row="(r) => ({ onClick: () => clicked(r.uuid) })">
        <template #expandedRowRender="{ record }"><p class="detail">Detail {{ record.name }}</p></template>
      </ITable>`,
      () => ({ data: records(1, 2), clicked }),
    )
    expect(bodyRows()[0]!.className).toContain('is-first')
    ;(bodyRows()[1] as HTMLElement).click()
    expect(clicked).toHaveBeenCalledWith('u2')
    expect(document.querySelector('[data-part="td"]')!.className).toContain('p-2')
    const expand = document.querySelector<HTMLButtonElement>('[data-part="expand"]')!
    expect(expand.getAttribute('aria-expanded')).toBe('false')
    expand.click()
    await nextTick()
    expect(document.querySelector('.detail')!.textContent).toBe('Detail Item 1')

    wrappers.splice(0).forEach((w) => w.unmount())
    mountTable(
      `<ITable :columns="[{ title: 'Name', dataIndex: 'name', key: 'name' }]" :data-source="tree" row-key="uuid" :pagination="false" />`,
      () => ({ tree: [{ uuid: 'p', name: 'Parent', children: [{ uuid: 'c', name: 'Child' }] }] }),
    )
    expect(cellTexts(0)).toEqual(['Parent'])
    // The indent and the button float, so block content in the cell sits beside them.
    expect(document.querySelector('[data-part="indent"]')!.className).toContain('float-start')
    expect(document.querySelector('[data-part="tree-expand"]')!.className).toContain('float-start')
    document.querySelector<HTMLButtonElement>('[data-part="tree-expand"]')!.click()
    await nextTick()
    expect(cellTexts(0)).toEqual(['Parent', 'Child'])
    expect(bodyRows()[1]!.querySelector('[data-part="indent"]')!.className).toContain('w-[15px]')
  })

  it('gives records without a key field a key of their own on every page and level', async () => {
    const page = ref(1)
    const data = Array.from({ length: 12 }, (_, i) => ({ name: `n${i}`, children: i === 0 ? [{ name: 'kid' }] : undefined }))
    mountTable(
      `<ITable :columns="[{ title: 'Name', dataIndex: 'name', key: 'name' }]" :data-source="data" :pagination="{ current: page }" :row-selection="{}" default-expand-all-rows />`,
      () => ({ data, page }),
    )
    const selected = () => [...document.querySelectorAll('[data-part="row"]')].map((r) => r.querySelector<HTMLInputElement>('input')!.checked)
    document.querySelector<HTMLInputElement>('[data-part="row"] input')!.click()
    await nextTick()
    expect(selected().slice(0, 3)).toEqual([true, false, false])
    expect(cellTexts(0)[1]).toBe('kid')
    page.value = 2
    await nextTick()
    expect(selected()).toEqual([false, false])
  })

  it('leaves the keys of a field in a sortable header to the field', async () => {
    const onChange = vi.fn()
    mountTable(
      `<ITable :columns="[{ title: 'Name', dataIndex: 'name', key: 'name', sorter: true }]" :data-source="[]" @change="onChange"><template #headerCell><input id="filter"></template></ITable>`,
      () => ({ onChange }),
    )
    const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    document.getElementById('filter')!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('sorts by a child column of a grouped header', async () => {
    const grouped = [{ key: 'use', title: 'Use', children: [{ key: 'qty', title: 'Qty', dataIndex: 'qty', sorter: (a: Rec, b: Rec) => a.qty - b.qty }] }]
    mountTable(`<ITable :columns="grouped" :data-source="data" row-key="uuid" :pagination="false" />`, () => ({ grouped, data: records(1, 5) }))
    document.querySelector<HTMLButtonElement>('[data-part="sorter"]')!.click()
    await nextTick()
    expect(cellTexts(0).map(Number)).toEqual(records(1, 5).map((r) => r.qty).sort((a, b) => a - b))
  })

  it('returns to page 1 on a sort and says so', async () => {
    const onChange = vi.fn()
    const onPage = vi.fn()
    mountTable(
      `<ITable :columns="columns" :data-source="data" row-key="uuid" :pagination="{ defaultCurrent: 3, pageSize: 2, onChange: onPage }" @change="onChange" />`,
      () => ({ columns, data: records(1, 6), onChange, onPage }),
    )
    expect(cellTexts(0)[0]).toBe('Item 5')
    document.querySelector<HTMLButtonElement>('[data-part="sorter"]')!.click()
    await nextTick()
    expect(onChange.mock.calls[0]![0].current).toBe(1)
    expect(onPage).toHaveBeenCalledWith(1, 2)
    expect(document.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe('1')
  })

  it('names the row on its checkbox and expander', () => {
    mountTable(
      `<ITable :columns="columns" :data-source="data" row-key="uuid" :row-selection="{}" :expandable="{ expandedRowRender: () => 'x' }" />`,
      () => ({ columns, data: records(1, 1) }),
    )
    expect(document.querySelector('[data-part="row"] input')!.getAttribute('aria-label')).toBe('Select row: Item 1')
    expect(document.querySelector('[data-part="expand"]')!.getAttribute('aria-label')).toBe('Expand row: Item 1')
    wrappers.splice(0).forEach((w) => w.unmount())
    mountTable(`<ITable :columns="columns" :data-source="data" row-key="uuid" row-label="uuid" :row-selection="{}" />`, () => ({ columns, data: records(1, 1) }))
    expect(document.querySelector('[data-part="row"] input')!.getAttribute('aria-label')).toBe('Select row: u1')
  })

  it('lets a cut cell be focused to read it', async () => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300)
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100)
    mountTable(`<ITable :columns="[{ title: 'Name', dataIndex: 'name', key: 'name', ellipsis: true }]" :data-source="data" row-key="uuid" />`, () => ({ data: records(1, 1) }))
    await nextTick()
    const cell = document.querySelector<HTMLElement>('[data-part="td"]')!
    expect(cell.getAttribute('tabindex')).toBe('0')
    expect(cell.title).toBe('Item 1')
    vi.restoreAllMocks()
  })

  it('can always scroll sideways', () => {
    mountTable(`<ITable :columns="columns" :data-source="[]" />`, () => ({ columns }))
    expect(document.querySelector('[data-part="scroll"]')!.className).toContain('overflow-x-auto')
  })

  it('a numeric column is end aligned with tabular digits, and its sort carets sit before the label', () => {
    mountTable(`<ITable :columns="columns" :data-source="data" row-key="uuid" />`, () => ({
      data: records(1, 2),
      columns: [
        { title: 'Name', dataIndex: 'name', key: 'name', sorter: true },
        { title: 'Totals', key: 'totals', numeric: true, children: [{ title: 'Qty', dataIndex: 'qty', key: 'qty', numeric: true, sorter: true }] },
        { title: 'Code', dataIndex: 'uuid', key: 'code', numeric: true, align: 'center' },
      ],
    }))
    const cells = [...bodyRows()[0]!.querySelectorAll('[data-part="td"]')]
    expect(cells[1]!.classList).toContain('text-end')
    expect(cells[1]!.classList).toContain('tabular-nums')
    expect(cells[2]!.classList).toContain('text-center')
    expect(cells[2]!.classList).not.toContain('text-end')
    expect(document.querySelector('[data-part="th-group"]')!.classList).toContain('text-end')
    const [name, qty] = [...document.querySelectorAll('[data-part="sorters"]')]
    expect(qty!.closest('th')!.classList).toContain('text-end')
    expect(qty!.classList).toContain('flex-row-reverse')
    expect(qty!.querySelector('button')!.classList).toContain('me-1')
    expect(qty!.querySelector('span')!.classList).not.toContain('flex-1')
    expect(name!.classList).not.toContain('flex-row-reverse')
    expect(name!.querySelector('button')!.classList).toContain('ms-1')
  })
})

describe('the type of a row', () => {
  it('takes records typed with an interface', () => {
    interface Order {
      id: string
      total: number
    }
    const rows: Order[] = [{ id: 'a', total: 1 }]
    // The type check of the package (`pnpm lint`) is the test: an interface has no index signature.
    const wrapper = mount(ITable, { props: { dataSource: rows, columns: [{ title: 'Total', dataIndex: 'total' }], rowKey: 'id', pagination: false } })
    expect(wrapper.text()).toContain('1')
  })

  describe('stack and fold', () => {
    const fitted = [
      { title: 'Name', dataIndex: 'name', key: 'name' },
      { title: 'City', dataIndex: ['meta', 'city'], key: 'city', fold: 'lg' as const },
      { title: () => 'Qty', dataIndex: 'qty', key: 'qty', label: 'In stock', fold: 'md' as const, width: 90 },
      { title: 'Actions', key: 'actions', label: false as const },
    ]
    const cells = () => [...bodyRows()[0]!.querySelectorAll<HTMLElement>('[data-part="td"]')]

    it('changes nothing of a table without them', () => {
      mountTable(`<ITable :columns="columns" :data-source="data" row-key="uuid" />`, () => ({ columns, data: records(1, 2) }))
      expect(document.querySelectorAll('[role="table"], [role="row"], [role="cell"], [data-label], [class*="table-stacked"], [class*="table-fold"], [class*="ispa-table"]')).toHaveLength(0)
    })

    it('draws every cell once, with its label and the roles of a table', () => {
      mountTable(`<ITable :columns="columns" :data-source="data" row-key="uuid" stack caption="Stock" />`, () => ({ columns: fitted, data: records(1, 2) }))
      expect(cells().map((cell) => cell.dataset.label)).toEqual([undefined, 'City', 'In stock', undefined])
      expect(document.querySelector('table')!.getAttribute('role')).toBe('table')
      expect(document.querySelector('caption')!.textContent).toBe('Stock')
      expect(document.querySelectorAll('[role="columnheader"]')).toHaveLength(4)
      expect(document.querySelector('[data-part="scroll"]')!.className).toContain('ispa-table-stack-sm')
      // Below 1200 and 992 the columns that stay have a track each.
      expect(document.querySelector('table')!.style.getPropertyValue('--ispa-table-lg').match(/minmax/g)).toHaveLength(3)
      expect(document.querySelector('table')!.style.getPropertyValue('--ispa-table-md').match(/minmax/g)).toHaveLength(2)
    })

    it('does not fold under a header group, and leaves an unknown size alone', () => {
      mountTable(`<ITable :columns="columns" :data-source="data" row-key="uuid" stack="huge" />`, () => ({ columns: [fitted[0], { title: 'Group', children: [fitted[1]] }], data: records(1, 1) }))
      expect(document.querySelectorAll('[role="table"]')).toHaveLength(0)
    })

    it('keeps the attributes of `customRow`, its role too', () => {
      mountTable(`<ITable :columns="columns" :data-source="data" row-key="uuid" stack :custom-row="() => ({ role: 'button', title: 'x' })" />`, () => ({ columns: fitted, data: records(1, 1) }))
      expect([bodyRows()[0]!.getAttribute('role'), bodyRows()[0]!.getAttribute('title')]).toEqual(['button', 'x'])
    })
  })
})
