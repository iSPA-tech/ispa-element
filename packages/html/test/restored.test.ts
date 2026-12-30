import { afterEach, expect, it } from 'vitest'
import '../src/index.ts'

// A browser that opens the page again puts values into the native controls and sends no event. The whole of it is in packages/gate/src/browser-lifecycle.spec.ts.
afterEach(() => {
  Reflect.deleteProperty(document, 'readyState')
  document.body.innerHTML = ''
})

it('each tag shows what the browser put into its native control', async () => {
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'interactive' })
  document.body.innerHTML = `
    <ispa-slider><input type="range" value="20"></ispa-slider>
    <ispa-select class="ispa-select"><span class="ispa-select__field"><select aria-label="Shelf"><option value="a">Shelf A</option><option value="b">Shelf B</option></select></span></ispa-select>
    <ispa-picker class="ispa-picker" format="DD/MM/YYYY"><span class="ispa-picker__field"><input type="date" value="2026-01-15" aria-label="Due"></span></ispa-picker>
    <ispa-tree class="ispa-tree" aria-label="Files"><ul><li><input type="checkbox" value="a"> A</li></ul></ispa-tree>`
  const native = <T extends Element>(selector: string) => document.querySelector<T>(selector)!
  native<HTMLInputElement>('[type="range"]').value = '21'
  native<HTMLSelectElement>('select').value = 'b'
  native<HTMLInputElement>('[type="date"]').value = '2027-02-28'
  native<HTMLInputElement>('[type="checkbox"]').checked = true
  window.dispatchEvent(new Event('pageshow'))
  await new Promise((resolve) => setTimeout(resolve, 40))
  expect(native<HTMLElement>('ispa-slider').style.getPropertyValue('--slider-pos')).toBe('21%')
  expect(native('.ispa-select__value').textContent).toContain('Shelf B')
  expect(native<HTMLInputElement>('ispa-picker [role="combobox"]').value).toBe('28/02/2027')
  expect(native('[role="treeitem"]').getAttribute('aria-checked')).toBe('true')
})
