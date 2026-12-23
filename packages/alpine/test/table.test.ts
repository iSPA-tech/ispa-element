import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaTable } from '../src/table.ts'
import { flush, mount } from './alpine.ts'

// `IspaAlpine` registers the component in `src/index.ts`; the test registers it itself.
Alpine.data('ispaTable', ispaTable)

afterEach(() => {
  document.body.innerHTML = ''
})

const box = (part: string, attrs = '') => `<input type="checkbox" data-part="${part}" ${attrs}>`
const selectable = (checked: string[] = []) => `
  <div x-data="ispaTable">
    <table>
      <thead><tr><th data-part="selection">${box('select-all')}</th></tr></thead>
      <tbody>
        ${['a', 'b', 'c'].map((k) => `<tr data-part="row" data-row-key="${k}" aria-selected="false"><td>${box('row-select', `name="selected[]" value="${k}" ${checked.includes(k) ? 'checked' : ''}`)}</td></tr>`).join('')}
      </tbody>
    </table>
  </div>`
const rowBoxes = (host: HTMLElement) => [...host.querySelectorAll<HTMLInputElement>('[data-part="row-select"]')]
const all = (host: HTMLElement) => host.querySelector<HTMLInputElement>('[data-part="select-all"]')!

describe('ispaTable selection', () => {
  it('select-all toggles every row and shows mixed', async () => {
    const host = await mount(selectable())
    all(host).click()
    await flush()
    expect(rowBoxes(host).map((b) => b.checked)).toEqual([true, true, true])
    expect(all(host).checked).toBe(true)
    expect(all(host).hasAttribute('aria-checked')).toBe(false)
    expect(host.querySelector('[data-part="row"]')!.getAttribute('aria-selected')).toBe('true')

    // One row off: the header is mixed, not checked.
    rowBoxes(host)[1]!.click()
    await flush()
    expect(all(host).checked).toBe(false)
    expect(all(host).indeterminate).toBe(true)
    expect(all(host).getAttribute('aria-checked')).toBe('mixed')

    // Select-all from mixed checks every row again; once more clears them.
    all(host).click()
    await flush()
    expect(rowBoxes(host).map((b) => b.checked)).toEqual([true, true, true])
    all(host).click()
    await flush()
    expect(rowBoxes(host).map((b) => b.checked)).toEqual([false, false, false])
    expect(all(host).indeterminate).toBe(false)
    expect(host.querySelector('[data-part="row"]')!.getAttribute('aria-selected')).toBe('false')
  })

  it('reads the first state from the rows the server checked', async () => {
    const host = await mount(selectable(['a']))
    expect(all(host).getAttribute('aria-checked')).toBe('mixed')
    expect(host.querySelector('[data-part="row"]')!.getAttribute('aria-selected')).toBe('true')
  })

  it('skips disabled rows', async () => {
    const host = await mount(selectable().replace('value="c"', 'value="c" disabled'))
    all(host).click()
    await flush()
    expect(rowBoxes(host).map((b) => b.checked)).toEqual([true, true, false])
    expect(all(host).checked).toBe(true)
  })
})

describe('ispaTable tree and expandable rows', () => {
  const tree = `
    <div x-data="ispaTable"><table><tbody>
      <tr data-part="row" data-row-key="a" data-level="0"><td><button data-part="tree-expand" aria-expanded="true"><span data-part="plus" class="hidden"></span></button></td></tr>
      <tr data-part="row" data-row-key="a1" data-level="1" data-parent="a"><td><button data-part="tree-expand" aria-expanded="false"><span data-part="plus"></span></button></td></tr>
      <tr data-part="row" data-row-key="a1x" data-level="2" data-parent="a1" hidden><td>leaf</td></tr>
      <tr data-part="row" data-row-key="b" data-level="0"><td>b</td></tr>
    </tbody></table></div>`

  it('collapses a parent with all its descendants and expands one level at a time', async () => {
    const host = await mount(tree)
    const row = (k: string) => host.querySelector<HTMLElement>(`[data-row-key="${k}"]`)!
    const toggle = (k: string) => row(k).querySelector<HTMLElement>('[data-part="tree-expand"]')!
    toggle('a1').click()
    await flush()
    expect(row('a1x').hidden).toBe(false)
    expect(toggle('a1').getAttribute('aria-expanded')).toBe('true')
    expect(toggle('a1').querySelector('[data-part="plus"]')!.classList.contains('hidden')).toBe(true)

    toggle('a').click()
    await flush()
    expect(row('a1').hidden).toBe(true)
    expect(row('a1x').hidden).toBe(true)
    expect(toggle('a').getAttribute('aria-expanded')).toBe('false')
    expect(row('b').hidden).toBe(false)

    // Expanding the parent again keeps the child's own state.
    toggle('a').click()
    await flush()
    expect(row('a1').hidden).toBe(false)
    expect(row('a1x').hidden).toBe(false)
  })

  it('shows and hides the expanded row of a row', async () => {
    const host = await mount(`
      <div x-data="ispaTable"><table><tbody>
        <tr data-part="row" data-row-key="a"><td><button data-part="expand" aria-expanded="false" aria-controls="p1"><span data-part="plus"></span></button></td></tr>
        <tr id="p1" data-part="expanded-row" data-for="a" hidden><td>Detail</td></tr>
      </tbody></table></div>`)
    const button = host.querySelector<HTMLElement>('[data-part="expand"]')!
    button.click()
    await flush()
    expect(host.querySelector<HTMLElement>('#p1')!.hidden).toBe(false)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    button.click()
    await flush()
    expect(host.querySelector<HTMLElement>('#p1')!.hidden).toBe(true)
  })

  it('leaves a table inside a cell to its own component', async () => {
    const inner = selectable(['a'])
    const host = await mount(selectable().replace('</td></tr>', `<div>${inner}</div></td></tr>`))
    const outer = host.firstElementChild as HTMLElement
    const nested = outer.querySelector<HTMLElement>('[x-data]')!
    const checks = () => [...nested.querySelectorAll<HTMLInputElement>('[data-part="row-select"]')].map((b) => b.checked)
    all(outer).click()
    await flush()
    expect(checks()).toEqual([true, false, false])
    expect(outer.querySelector<HTMLInputElement>('[data-row-key="c"]:last-child [data-part="row-select"]')).toBeTruthy()
    all(nested).click()
    await flush()
    expect(checks()).toEqual([true, true, true])
    expect(all(outer).checked).toBe(true)
  })
})
