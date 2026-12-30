import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ispaCascader } from '../src/cascader.ts'
import { flush, mount } from './alpine.ts'

// The coordinator registers `ispaCascader` in the plugin; the test does it itself, before the first mount starts Alpine.
Alpine.data('ispaCascader', ispaCascader)

afterEach(() => {
  document.body.innerHTML = ''
})

const PLACES = [
  { value: 1, label: 'Hà Nội', disabled: false, children: [{ value: 11, label: 'Ba Đình', disabled: false, children: [] }, { value: 12, label: 'Cầu Giấy', disabled: true, children: [] }, { value: 13, label: 'Đống Đa', disabled: false, children: [] }] },
  { value: 2, label: 'Đà Nẵng', disabled: false, children: [{ value: 21, label: 'Hải Châu', disabled: false, children: [] }, { value: 22, label: 'Sơn Trà', disabled: false, children: [] }] },
  { value: 3, label: 'Huế', disabled: false, children: [] },
]

const attr = (cfg: Record<string, unknown>) =>
  JSON.stringify({ options: PLACES, value: null, name: 'area', multiple: false, changeOnSelect: false, showSearch: false, allowClear: true, disabled: false, ...cfg }).replace(/"/g, '&quot;')

/** The markup of `cascader.blade.php` in its server state: the native select, the hidden field, the closed panel, the templates. */
const markup = (cfg: Record<string, unknown> = {}) => `
  <span x-data="ispaCascader(${attr(cfg)})" class="group/cascader">
    <span data-part="native"><select name="area" aria-label="Area"><option value="">Pick</option><option value="3" selected>Huế</option></select></span>
    <span data-part="field" hidden>
      <span data-part="tag-list"></span>
      <template data-part="tag-template"><span data-part="tag"><span data-part="tag-label"></span><button type="button" data-part="tag-remove" aria-label="Remove"></button></span></template>
      <span data-part="value" hidden></span>
      <span data-part="placeholder">Pick an area</span>
      <input data-part="input" role="combobox" aria-expanded="false" aria-controls="cp" aria-label="Area" ${cfg.showSearch ? '' : 'readonly'} />
      <span data-part="suffix"><button type="button" data-part="clear" aria-label="Clear"></button></span>
    </span>
    <span data-part="inputs"></span>
    <div id="cp" role="tree" hidden data-class-column="col" data-class-results="res" data-class-active="is-active" data-class-chosen="is-chosen" data-class-enabled="on" data-class-disabled="off" data-class-box-off="box-off" data-class-box-on="box-on">
      <div data-part="empty" hidden>No data</div>
      <div data-part="columns"></div>
      <div data-part="results" hidden></div>
    </div>
    <template data-part="row-template"><div role="treeitem"><span data-part="checkbox" hidden><svg data-part="check" hidden></svg><svg data-part="mixed" hidden></svg></span><span data-part="label"></span><svg data-part="chevron" hidden></svg></div></template>
  </span>`

const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
const posted = (root: Element) => Array.from(root.querySelectorAll<HTMLInputElement>('[data-part="inputs"] input')).map((i) => `${i.name}=${i.value}`)
const type = async (input: HTMLInputElement, text: string) => {
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}
const active = (root: Element) => root.querySelector(`#${root.querySelector('input')!.getAttribute('aria-activedescendant')}`)?.textContent ?? ''
const row = (root: Element, label: string) => Array.from(root.querySelectorAll<HTMLElement>('[role="treeitem"], [role="option"]')).find((el) => el.textContent?.trim() === label)!
const labels = (root: Element, column: number) => Array.from(root.querySelectorAll(`[data-part="columns"] > :nth-child(${column + 1}) [role="treeitem"]`)).map((el) => el.textContent?.trim())

describe('ispaCascader', () => {
  it('cascader keyboard and search', async () => {
    // --- the keyboard through the columns
    const host = await mount(markup({ value: [2, 22] }))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('input')!
    const panel = root.querySelector<HTMLElement>('#cp')!
    const changes: unknown[] = []
    root.addEventListener('change', (e) => changes.push((e as CustomEvent).detail))

    // Alpine takes over: the native select is gone, the field shows the chosen path, the fields carry the path.
    expect(root.querySelector('[data-part="native"]')).toBeNull()
    expect(root.querySelector('select')).toBeNull()
    expect(root.querySelector<HTMLElement>('[data-part="field"]')!.hidden).toBe(false)
    expect(root.querySelector('[data-part="value"]')!.textContent).toBe('Đà Nẵng / Sơn Trà')
    expect(posted(root)).toEqual(['area[]=2', 'area[]=22'])
    expect(panel.hidden).toBe(true)

    input.focus()
    press(input, 'ArrowDown') // opens on the chosen path
    await flush()
    expect(input.getAttribute('aria-expanded')).toBe('true')
    expect(panel.hidden).toBe(false)
    expect(labels(root, 0)).toEqual(['Hà Nội', 'Đà Nẵng', 'Huế'])
    expect(labels(root, 1)).toEqual(['Hải Châu', 'Sơn Trà'])
    expect(active(root)).toBe('Sơn Trà')
    expect(row(root, 'Đà Nẵng').getAttribute('aria-expanded')).toBe('true')

    press(input, 'ArrowUp')
    expect(active(root)).toBe('Hải Châu')
    press(input, 'ArrowLeft') // back to the parent column
    expect(active(root)).toBe('Đà Nẵng')
    press(input, 'ArrowUp')
    press(input, 'ArrowRight') // into Hà Nội: the first enabled child
    expect(active(root)).toBe('Ba Đình')
    press(input, 'ArrowDown') // Cầu Giấy is disabled
    expect(active(root)).toBe('Đống Đa')
    expect(row(root, 'Cầu Giấy').getAttribute('aria-disabled')).toBe('true')
    press(input, 'Home')
    expect(active(root)).toBe('Ba Đình')
    press(input, 'End')
    expect(active(root)).toBe('Đống Đa')
    press(input, 'Enter') // a leaf chooses and closes
    await flush()
    expect(panel.hidden).toBe(true)
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(posted(root)).toEqual(['area[]=1', 'area[]=13'])
    expect(root.querySelector('[data-part="value"]')!.textContent).toBe('Hà Nội / Đống Đa')
    expect(changes).toEqual([{ value: [1, 13], labels: ['Hà Nội', 'Đống Đa'] }])

    // A branch only opens; Escape closes and keeps the value.
    press(input, 'ArrowDown')
    press(input, 'ArrowLeft')
    press(input, 'Enter')
    expect(panel.hidden).toBe(false)
    expect(posted(root)).toEqual(['area[]=1', 'area[]=13'])
    press(input, 'Escape')
    await flush()
    expect(panel.hidden).toBe(true)
    expect(posted(root)).toEqual(['area[]=1', 'area[]=13'])

    host.remove()

    // --- search: whole paths, Enter chooses the first, no match shows the empty text
    const host2 = await mount(markup({ showSearch: true }))
    const root2 = host2.firstElementChild as HTMLElement
    const field = root2.querySelector<HTMLInputElement>('input')!
    const panel2 = root2.querySelector<HTMLElement>('#cp')!
    expect(posted(root2)).toEqual(['area=']) // nothing chosen posts an empty value
    await type(field, 'sơn')
    expect(panel2.hidden).toBe(false)
    expect(panel2.getAttribute('role')).toBe('listbox')
    expect(Array.from(panel2.querySelectorAll('[role="option"]')).map((el) => el.textContent?.trim())).toEqual(['Đà Nẵng / Sơn Trà'])
    press(field, 'Enter')
    await flush()
    expect(posted(root2)).toEqual(['area[]=2', 'area[]=22'])
    expect(root2.querySelector('[data-part="value"]')!.textContent).toBe('Đà Nẵng / Sơn Trà')
    expect(panel2.hidden).toBe(true)
    expect(field.value).toBe('')

    await type(field, 'zzz')
    expect(panel2.querySelector<HTMLElement>('[data-part="empty"]')!.hidden).toBe(false)
    expect(panel2.querySelectorAll('[role="option"]')).toHaveLength(0)
    press(field, 'Escape')
    await flush()
    expect(panel2.hidden).toBe(true)
  })

  it('opens by click, closes on an outside click, clears, and changeOnSelect chooses a branch', async () => {
    const host = await mount(markup({ changeOnSelect: true, value: [3] }))
    const root = host.firstElementChild as HTMLElement
    const panel = root.querySelector<HTMLElement>('#cp')!
    root.querySelector<HTMLInputElement>('input')!.click()
    root.querySelector<HTMLElement>('[data-part="field"]')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await flush()
    expect(panel.hidden).toBe(false)
    row(root, 'Hà Nội').click() // a branch is chosen too, its column opens, the panel stays
    await flush()
    expect(posted(root)).toEqual(['area[]=1'])
    expect(panel.hidden).toBe(false)
    expect(labels(root, 1)).toEqual(['Ba Đình', 'Cầu Giấy', 'Đống Đa'])
    row(root, 'Cầu Giấy').click() // disabled: nothing happens
    expect(posted(root)).toEqual(['area[]=1'])
    row(root, 'Đống Đa').click()
    await flush()
    expect(posted(root)).toEqual(['area[]=1', 'area[]=13'])
    expect(panel.hidden).toBe(true)

    // Outside click closes.
    root.querySelector<HTMLElement>('[data-part="field"]')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await flush()
    expect(panel.hidden).toBe(false)
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flush()
    expect(panel.hidden).toBe(true)

    // Clear.
    root.querySelector<HTMLElement>('[data-part="clear"]')!.click()
    await flush()
    expect(posted(root)).toEqual(['area='])
    expect(root.querySelector<HTMLElement>('[data-part="placeholder"]')!.hidden).toBe(false)
  })

  it('several paths: checkboxes, a full branch reports the branch, tags, Backspace, one hidden group per path', async () => {
    const host = await mount(markup({ multiple: true }))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('input')!
    input.focus()
    press(input, 'ArrowDown')
    await flush()
    row(root, 'Đà Nẵng').click() // opens its column
    await flush()
    const box = (label: string) => row(root, label).querySelector<HTMLElement>('[data-part="checkbox"]')!
    expect(box('Hải Châu').hidden).toBe(false)
    box('Hải Châu').click()
    await flush()
    expect(row(root, 'Đà Nẵng').getAttribute('aria-checked')).toBe('mixed')
    expect(posted(root)).toEqual(['area[0][]=2', 'area[0][]=21'])
    box('Sơn Trà').click()
    await flush()
    expect(row(root, 'Đà Nẵng').getAttribute('aria-checked')).toBe('true')
    expect(posted(root)).toEqual(['area[0][]=2']) // both leaves: the branch itself
    box('Huế').click()
    await flush()
    expect(posted(root)).toEqual(['area[0][]=2', 'area[1][]=3'])
    expect(Array.from(root.querySelectorAll('[data-part="tag"] [data-part="tag-label"]')).map((el) => el.textContent)).toEqual(['Đà Nẵng', 'Huế'])
    press(input, 'Escape')
    await flush()
    press(input, 'Backspace')
    await flush()
    expect(posted(root)).toEqual(['area[0][]=2'])
    root.querySelector<HTMLElement>('[data-part="tag-remove"]')!.click()
    await flush()
    expect(posted(root)).toEqual([])
  })

  it('a disabled cascader posts nothing and does not open', async () => {
    const host = await mount(markup({ disabled: true, value: [3] }))
    const root = host.firstElementChild as HTMLElement
    const input = root.querySelector<HTMLInputElement>('input')!
    press(input, 'ArrowDown')
    await flush()
    expect(root.querySelector<HTMLElement>('#cp')!.hidden).toBe(true)
    expect(posted(root)).toEqual([])
    expect(root.querySelector('[data-part="value"]')!.textContent).toBe('Huế')
  })
})

it('multiple: Enter checks a branch; a path that is not loaded stays and the right tag is removed', async () => {
  const host = await mount(markup({ multiple: true, value: [[9, 91], [3]] }))
  const root = host.firstElementChild as HTMLElement
  const input = root.querySelector<HTMLInputElement>('input')!
  press(input, 'ArrowDown')
  press(input, 'ArrowDown')
  press(input, 'Enter')
  await flush()
  expect(posted(root)).toEqual(['area[0][]=9', 'area[0][]=91', 'area[1][]=2', 'area[2][]=3'])
  press(input, 'Backspace') // the last path that shows
  expect(posted(root)).toEqual(['area[0][]=9', 'area[0][]=91', 'area[1][]=2'])
})

it('Backspace and Delete clear a single value', async () => {
  for (const key of ['Backspace', 'Delete']) {
    const host = await mount(markup({ value: [3] }))
    const root = host.firstElementChild as HTMLElement
    press(root.querySelector('input')!, key)
    expect(posted(root)).toEqual(['area='])
    host.remove()
  }
})

describe('ispaCascader and an input method', () => {
  afterEach(() => void vi.useRealTimers())
  const compose = (input: HTMLInputElement, text: string) => {
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    input.value = text
    input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
  }
  it('asks at a pause or at the end, once for each text, and not after the field was left', async () => {
    const root = (await mount(markup({ showSearch: true }))).firstElementChild!
    const input = root.querySelector<HTMLInputElement>('[data-part="input"]')!
    const asked: unknown[] = []
    root.addEventListener('search', (event) => asked.push((event as CustomEvent).detail))
    vi.useFakeTimers()
    compose(input, 'Hu')
    vi.advanceTimersByTime(399)
    expect(asked).toEqual([])
    vi.advanceTimersByTime(1)
    expect(asked).toEqual(['Hu'])
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
    expect(asked).toEqual(['Hu'])
    compose(input, 'Huế')
    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
    vi.advanceTimersByTime(1000)
    expect(asked).toEqual(['Hu', 'Huế'])
    compose(input, 'Huế x')
    input.dispatchEvent(new FocusEvent('blur'))
    vi.advanceTimersByTime(1000)
    expect(asked).toEqual(['Hu', 'Huế'])
  })
})
