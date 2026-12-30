import { mount } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import { ICheckbox, ICheckboxGroup, IChipGroup, IColorInput, IInput, IInputNumber, IOtpInput, IRadio, IRadioGroup, ITextarea } from '../src'

// A browser that opens the page again puts values into the native controls of a server's HTML and sends no event. The whole of it is in
// packages/gate/src/browser-lifecycle.spec.ts.
const OPTIONS = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
afterEach(() => {
  Reflect.deleteProperty(document, 'readyState')
  document.body.innerHTML = ''
})

it('gives way to the value that the page holds', async () => {
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'interactive' })
  const page = mount(
    {
      render: () =>
        h('form', [
          h(IInput, { name: 'title', modelValue: 'Old' }), h(ITextarea, { name: 'notes', modelValue: 'Old' }), h(IInputNumber, { name: 'copies', modelValue: 1 }), h(IOtpInput, { name: 'code', modelValue: '12' }),
          h(IColorInput, { name: 'color', modelValue: '#112233' }), h(ICheckbox, { name: 'agree', modelValue: false }), h(IRadio, { name: 'one', value: 'x', checked: false }),
          h(ICheckboxGroup, { name: 'boxes', options: OPTIONS, modelValue: ['a'] }), h(IRadioGroup, { name: 'genre', options: OPTIONS, modelValue: 'a' }),
          h(IRadioGroup, { name: 'card', options: OPTIONS, modelValue: 'a', optionType: 'card' }), h(IRadioGroup, { name: 'button', options: OPTIONS, modelValue: 'a', optionType: 'button' }),
          h(IChipGroup, { name: 'chip', label: 'Chip', options: OPTIONS, modelValue: 'a' }),
        ]),
    },
    { attachTo: document.body },
  )
  await nextTick()
  const form = page.element as HTMLFormElement
  const controls = () => [...form.querySelectorAll<HTMLInputElement>('input, textarea')].map((el) => (el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value))
  const first = controls()
  for (const el of form.querySelectorAll<HTMLInputElement>('input, textarea')) {
    if (el.type === 'checkbox' || el.type === 'radio') el.checked = !el.checked
    else el.value = el.type === 'color' ? '#778899' : '7'
  }
  expect(controls()).not.toEqual(first)
  window.dispatchEvent(new Event('pageshow'))
  await new Promise((resolve) => setTimeout(resolve, 40))
  expect(controls()).toEqual(first)
  page.unmount()
})
