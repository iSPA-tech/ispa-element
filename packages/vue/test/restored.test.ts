import { mount } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import { ICheckbox, ICheckboxGroup, IChipGroup, IColorInput, IInput, IInputNumber, IOtpInput, IPricingToggle, IRadio, IRadioGroup, ITextarea } from '../src'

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

const wait = () => new Promise((resolve) => setTimeout(resolve, 40))
const restoring = async () => {
  window.dispatchEvent(new Event('pageshow'))
  await wait()
}

it.each(['interactive', 'complete'])('a group of cards leaves the other controls in it alone (%s)', async (state) => {
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => state })
  const page = mount(
    {
      render: () =>
        h(IRadioGroup, { name: 'delivery', modelValue: 'courier' }, () => [
          h(IRadio, { value: 'courier' }, () => 'Courier'), h(IRadio, { value: 'shop' }, () => 'Shop'),
          h(ICheckbox, { name: 'gift', modelValue: true }), h('input', { type: 'checkbox', name: 'own', checked: true }),
          h(IRadioGroup, { name: 'speed', modelValue: 'fast', options: ['fast', 'slow'], optionType: 'card' }),
        ]),
    },
    { attachTo: document.body },
  )
  await wait()
  const on = () => [...document.querySelectorAll<HTMLInputElement>('input:checked')].map((input) => input.name)
  expect(on()).toEqual(['delivery', 'gift', 'own', 'speed'])
  await restoring()
  expect(on()).toEqual(['delivery', 'gift', 'own', 'speed'])
  page.unmount()
})

it('a card is chosen for the very value of its option, and the cycle of the prices stays', async () => {
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'interactive' })
  const cards = mount(IRadioGroup, { props: { options: [1, 2], modelValue: '1', optionType: 'card' }, attachTo: document.body })
  const prices = mount(IPricingToggle, { props: { plans: [{ name: 'A', monthly: 1, yearly: 1 }, { name: 'B', monthly: 2, yearly: 2 }], cycle: 'yearly' } as never, attachTo: document.body })
  const before = prices.findAll('input').map((input) => input.element.checked)
  await restoring()
  expect(cards.findAll('input').map((input) => input.element.checked)).toEqual([false, false])
  expect(prices.findAll('input').map((input) => input.element.checked)).toEqual(before)
  expect(before.filter(Boolean).length).toBeGreaterThan(0)
  cards.unmount()
  prices.unmount()
})

it.each([['IInput', IInput], ['ITextarea', ITextarea]] as const)('%s with only a default value keeps the text of the browser', async (_, field) => {
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'interactive' })
  const page = mount(field as typeof IInput, { props: { defaultValue: 'Old', showCount: true }, attachTo: document.body })
  const el = page.find<HTMLInputElement>('input, textarea').element
  el.value = 'Newer'
  await restoring()
  expect([el.value, page.find('[data-part="count"]').text()]).toEqual(['Newer', '5'])
  page.unmount()
})
