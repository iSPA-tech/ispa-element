import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { ICascader, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const OPTIONS = [
  { id: 1, name: 'Hà Nội', children: [{ id: 11, name: 'Ba Đình' }, { id: 12, name: 'Cầu Giấy', disabled: true }] },
  { id: 2, name: 'Đà Nẵng', children: [{ id: 21, name: 'Hải Châu' }, { id: 22, name: 'Sơn Trà' }] },
  { id: 3, name: 'Huế' },
]
const NAMES = { label: 'name', value: 'id' }

const wrappers: Array<{ unmount(): void }> = []
function mountWith(template: string, state: Record<string, unknown> = {}) {
  const w = mount({ components: { ICascader }, setup: () => ({ options: OPTIONS, names: NAMES, ...state }), template }, { attachTo: document.body, global: { plugins: [IspaElement] } })
  wrappers.push(w)
  return w
}
type W = ReturnType<typeof mountWith>
const input = (w: W) => w.get<HTMLInputElement>('input[role="combobox"]')
const panel = () => document.body.querySelector<HTMLElement>('[role="tree"], [role="listbox"]')
const column = (n: number) => [...(document.body.querySelectorAll(`[data-column="${n}"] [role="treeitem"]`) as NodeListOf<HTMLElement>)]
const texts = (els: HTMLElement[]) => els.map((e) => e.textContent!.trim())
const row = (label: string) => [...document.body.querySelectorAll<HTMLElement>('[role="treeitem"], [role="option"]')].find((e) => e.textContent!.trim() === label)!
const shown = (w: W) => w.get('[data-part="value"]').text()
const click = async (el: Element | null) => {
  el!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flushPromises()
}
const open = async (w: W) => {
  await input(w).trigger('click')
  await flushPromises()
}
const press = async (w: W, key: string, init: KeyboardEventInit = {}) => {
  await input(w).trigger('keydown', { key, ...init })
  await flushPromises()
}
const emitted = (w: W, name = 'update:modelValue') => w.findComponent(ICascader).emitted(name) ?? []

afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('ICascader', () => {
  it('matches its contract', () => expectContract(ICascader, 'cascader'))

  it('shows the chosen path and opens a tree with a column per level', async () => {
    const w = mountWith('<ICascader :model-value="[2, 22]" :options="options" :field-names="names" placeholder="Pick" />')
    expect(shown(w)).toBe('Đà Nẵng / Sơn Trà')
    await open(w)
    expect(panel()!.getAttribute('role')).toBe('tree')
    expect(texts(column(0))).toEqual(['Hà Nội', 'Đà Nẵng', 'Huế'])
    expect(texts(column(1))).toEqual(['Hải Châu', 'Sơn Trà'])
    expect(column(2)).toHaveLength(0)
    expect(row('Sơn Trà').getAttribute('aria-selected')).toBe('true')
    expect(row('Đà Nẵng').getAttribute('aria-expanded')).toBe('true')
    expect(row('Huế').getAttribute('aria-expanded')).toBeNull()
    expect(row('Ba Đình') ).toBeUndefined()
  })

  it('a click expands a branch, a leaf chooses and closes, and change reports the options', async () => {
    const w = mountWith('<ICascader :options="options" :field-names="names" />')
    await open(w)
    await click(row('Hà Nội'))
    expect(texts(column(1))).toEqual(['Ba Đình', 'Cầu Giấy'])
    expect(emitted(w)).toHaveLength(0) // a branch alone chooses nothing
    await click(row('Ba Đình'))
    expect(emitted(w)[0]).toEqual([[1, 11]])
    const [value, options] = emitted(w, 'change')[0] as [unknown[], unknown[]]
    expect(value).toEqual([1, 11])
    expect(options).toEqual([OPTIONS[0], OPTIONS[0]?.children?.[0]]) // the options as the page wrote them
    expect(panel()).toBeNull()
  })

  it('changeOnSelect chooses a branch and keeps the menu open', async () => {
    const w = mountWith('<ICascader :options="options" :field-names="names" change-on-select />')
    await open(w)
    await click(row('Đà Nẵng'))
    expect(emitted(w)[0]).toEqual([[2]])
    expect(panel()).not.toBeNull()
    expect(texts(column(1))).toEqual(['Hải Châu', 'Sơn Trà'])
    await click(row('Sơn Trà'))
    expect(emitted(w)[1]).toEqual([[2, 22]])
    expect(panel()).toBeNull()
  })

  it('disabled options cannot be chosen', async () => {
    const w = mountWith('<ICascader :options="options" :field-names="names" />')
    await open(w)
    await click(row('Hà Nội'))
    expect(row('Cầu Giấy').getAttribute('aria-disabled')).toBe('true')
    await click(row('Cầu Giấy'))
    expect(emitted(w)).toHaveLength(0)
  })

  it('keyboard: arrows move, right expands, left goes back, Enter chooses, Escape closes', async () => {
    const w = mountWith('<ICascader :options="options" :field-names="names" />')
    await press(w, 'ArrowDown') // opens on the first option
    expect(panel()).not.toBeNull()
    expect(input(w).attributes('aria-expanded')).toBe('true')
    const active = () => document.getElementById(input(w).attributes('aria-activedescendant')!)?.textContent?.trim()
    expect(active()).toBe('Hà Nội')
    await press(w, 'ArrowDown')
    expect(active()).toBe('Đà Nẵng')
    await press(w, 'ArrowRight')
    expect(active()).toBe('Hải Châu')
    await press(w, 'ArrowDown')
    expect(active()).toBe('Sơn Trà')
    await press(w, 'ArrowDown') // no wrap past the end
    expect(active()).toBe('Sơn Trà')
    await press(w, 'ArrowLeft')
    expect(active()).toBe('Đà Nẵng')
    await press(w, 'ArrowDown')
    expect(active()).toBe('Huế')
    await press(w, 'Enter') // a leaf at the root chooses
    expect(emitted(w)[0]).toEqual([[3]])
    expect(panel()).toBeNull()
    await press(w, 'ArrowDown')
    expect(panel()).not.toBeNull()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(panel()).toBeNull()
    expect(emitted(w)).toHaveLength(1)
  })

  it('arrow keys skip disabled options', async () => {
    const w = mountWith('<ICascader :model-value="[1, 11]" :options="options" :field-names="names" />')
    await open(w)
    const active = () => document.getElementById(input(w).attributes('aria-activedescendant')!)?.textContent?.trim()
    expect(active()).toBe('Ba Đình')
    await press(w, 'ArrowDown')
    expect(active()).toBe('Ba Đình') // Cầu Giấy is disabled and last
  })

  it('showSearch lists the matching paths, Enter chooses', async () => {
    const searched: string[] = []
    const v = ref<unknown[] | null>(null)
    const w = mountWith('<ICascader v-model="v" :options="options" :field-names="names" show-search @search="onSearch" />', { v, onSearch: (q: string) => searched.push(q) })
    await open(w)
    await input(w).setValue('hải')
    await flushPromises()
    expect(searched).toEqual(['hải'])
    expect(panel()!.getAttribute('role')).toBe('listbox')
    const rows = [...document.body.querySelectorAll('[role="option"]')].map((e) => e.textContent!.trim())
    expect(rows).toEqual(['Đà Nẵng / Hải Châu'])
    await press(w, 'ArrowDown')
    await press(w, 'Enter')
    expect(emitted(w)[0]).toEqual([[2, 21]])
    expect(input(w).element.value).toBe('')
    expect(shown(w)).toBe('Đà Nẵng / Hải Châu')
  })

  it('search with no match shows the not-found text', async () => {
    const w = mountWith('<ICascader :options="options" :field-names="names" show-search not-found-content="Nothing" />')
    await open(w)
    await input(w).setValue('zzz')
    await flushPromises()
    expect(panel()!.querySelector('[data-part="empty"]')!.textContent).toBe('Nothing')
  })

  it('allowClear empties the value', async () => {
    const w = mountWith('<ICascader :model-value="[3]" :options="options" :field-names="names" />')
    await w.get('[data-part="clear"]').trigger('click')
    expect(emitted(w)[0]).toEqual([undefined])
    expect(emitted(w, 'change')[0]).toEqual([undefined, []])
  })

  it('multiple checks leaves, reports a full branch as its parent and shows tags', async () => {
    const v = ref<unknown[][]>([])
    const w = mountWith('<ICascader v-model="v" multiple :options="options" :field-names="names" />', { v })
    await open(w)
    await click(row('Đà Nẵng'))
    await click(row('Hải Châu').querySelector('[data-part="checkbox"]'))
    expect(v.value).toEqual([[2, 21]])
    expect(row('Đà Nẵng').getAttribute('aria-checked')).toBe('mixed')
    await click(row('Sơn Trà').querySelector('[data-part="checkbox"]'))
    expect(v.value).toEqual([[2]]) // both leaves: the parent stands for them
    expect(row('Đà Nẵng').getAttribute('aria-checked')).toBe('true')
    expect(panel()).not.toBeNull() // multiple keeps the menu open
    await click(row('Huế').querySelector('[data-part="checkbox"]'))
    expect(v.value).toEqual([[2], [3]])
    expect([...w.findAll('[data-part="tag"]')].map((t) => t.text())).toEqual(['Đà Nẵng', 'Huế'])
    await press(w, 'Backspace')
    expect(v.value).toEqual([[2]])
    await w.get('[data-part="tag-remove"]').trigger('click')
    expect(v.value).toEqual([])
  })

  it('has the combobox and tree attributes', async () => {
    const w = mountWith('<ICascader :model-value="[2, 22]" :options="options" :field-names="names" aria-label="City" />')
    expect(input(w).attributes('aria-haspopup')).toBe('tree')
    expect(input(w).attributes('aria-expanded')).toBe('false')
    expect(input(w).attributes('aria-label')).toBe('City')
    await open(w)
    expect(input(w).attributes('aria-controls')).toBe(panel()!.id)
    expect(row('Sơn Trà').getAttribute('aria-level')).toBe('2')
    expect(row('Hà Nội').getAttribute('aria-level')).toBe('1')
  })

  it('uses the floating layer of the select', async () => {
    const w = mountWith('<ICascader :options="options" :field-names="names" />')
    await open(w)
    const classes = [...panel()!.classList]
    for (const c of ['fixed', 'z-(--z-tip)', 'expressive:animate-pop-in', 'depth:bg-glass']) expect(classes, c).toContain(c)
  })

  it('an empty list shows the not-found text', async () => {
    const w = mountWith('<ICascader :options="[]" />')
    await open(w)
    expect(panel()!.querySelector('[data-part="empty"]')!.textContent).toBe('No data')
  })
})

it('Enter checks a highlighted branch with multiple, and keeps a path that is not loaded', async () => {
  const v = ref<unknown[]>([[9, 91]])
  const w = mountWith('<ICascader v-model="v" :options="options" :field-names="names" multiple />', { v })
  await input(w).trigger('keydown', { key: 'ArrowDown' })
  await input(w).trigger('keydown', { key: 'ArrowDown' })
  await input(w).trigger('keydown', { key: 'Enter' })
  await flushPromises()
  expect(v.value).toEqual([[9, 91], [2]])
})

it('Backspace and Delete clear a single value, only with allowClear and no text', async () => {
  for (const key of ['Backspace', 'Delete']) {
    const v = ref<unknown>([3])
    const w = mountWith('<ICascader v-model="v" :options="options" :field-names="names" show-search />', { v })
    await input(w).setValue('h')
    await input(w).trigger('keydown', { key })
    expect(v.value).toEqual([3])
    await input(w).setValue('')
    await input(w).trigger('keydown', { key })
    expect(v.value).toBeUndefined()
  }
  const kept = ref<unknown>([3])
  const w = mountWith('<ICascader v-model="v" :options="options" :field-names="names" :allow-clear="false" />', { v: kept })
  await input(w).trigger('keydown', { key: 'Backspace' })
  expect(kept.value).toEqual([3])
})
