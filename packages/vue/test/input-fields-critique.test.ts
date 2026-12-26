// Regression tests of the field fixes from the design critique of 2026-12-26, across the field components.
import { flushPromises, mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { IspaElement } from '../src/index.ts'
import { loadDayjs } from '../src/pickers/date-value.ts'

beforeAll(() => loadDayjs())
const wrappers: Array<{ unmount(): void }> = []
function mountWith(template: string, state: Record<string, unknown> = {}) {
  const w = mount({ setup: () => state, template }, { attachTo: document.body, global: { plugins: [IspaElement] } })
  wrappers.push(w)
  return w
}
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
  vi.useRealTimers()
})
const click = async (el: Element | null) => {
  el!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flushPromises()
}
const pressOutside = async () => {
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  await flushPromises()
}
const option = (column: string, value: number) => document.body.querySelector(`[data-column="${column}"] [role="option"][data-value="${value}"]`)

describe('in a disabled form', () => {
  it.each([
    ['<i-input model-value="a" allow-clear />', '[data-part="field"]'],
    ['<i-textarea />', '[data-part="field"]'],
    ['<i-input-number />', '[data-part="field"]'],
    ['<i-auto-complete />', '[data-part="field"]'],
    ['<i-color-input />', '[data-part="field"]'],
    ['<i-cascader />', '[data-part="field"]'],
    ['<i-date-picker />', '[data-part="field"]'],
    ['<i-range-picker />', '[data-part="field"]'],
    ['<i-time-picker />', '[data-part="field"]'],
    ['<i-time-range-picker />', '[data-part="field"]'],
  ])('%s looks disabled', (tag, field) => {
    const w = mountWith(`<i-form disabled>${tag}</i-form>`)
    expect(w.get(field).classes()).toContain('bg-surface-sunken')
    expect(w.find('[data-part="clear"]').exists()).toBe(false)
  })

  it('the code field is disabled', () => {
    const w = mountWith('<i-form disabled><i-otp-input /></i-form>')
    expect(w.get('.i-otp-input').attributes('data-disabled')).toBe('true')
  })
})

describe('form rules', () => {
  const rules = { code: [{ required: true, message: 'Required' }] }

  it('a typed code and a chosen colour clear the error of their item', async () => {
    const model = ref({ code: '', colour: '' })
    const form = ref<{ validate(): Promise<unknown> } | null>(null)
    const w = mountWith(
      `<i-form ref="form" :model="model" :rules="rules">
        <i-form-item name="code" label="Code"><i-otp-input v-model="model.code" /></i-form-item>
        <i-form-item name="colour" label="Colour"><i-color-input v-model="model.colour" :presets="['#000000']" /></i-form-item>
      </i-form>`,
      { model, form, rules: { ...rules, colour: [{ required: true, message: 'Pick one' }] } },
    )
    await form.value!.validate().catch(() => {})
    await flushPromises()
    const code = w.get('.i-otp-input input')
    expect(code.attributes('aria-invalid')).toBe('true')
    expect(w.get('label').attributes('for')).toBe(code.attributes('id'))
    expect(w.text()).toContain('Pick one')
    await code.setValue('123456')
    await w.get('[data-part="preset"]').trigger('click')
    await new Promise((done) => setTimeout(done, 0))
    await flushPromises()
    expect(code.attributes('aria-invalid')).toBeUndefined()
    expect(w.text()).not.toContain('Pick one')
  })
})

describe('pickers', () => {
  it('an overnight range keeps its order with allowOvernight, and says so when it swaps without', async () => {
    const night = ref<unknown>(null)
    const swapped = ref<unknown>(null)
    const w = mountWith(
      `<i-time-range-picker v-model="night" allow-overnight format="HH:mm" value-format="HH:mm" />
       <i-time-range-picker v-model="swapped" format="HH:mm" value-format="HH:mm" />`,
      { night, swapped },
    )
    const inputs = w.findAll('input')
    for (const [i, text] of [[0, '22:00'], [1, '06:00'], [2, '22:00'], [3, '06:00']] as const) {
      await inputs[i]!.setValue(text)
      await inputs[i]!.trigger('keydown', { key: 'Enter' })
      await flushPromises()
    }
    expect(night.value).toEqual(['22:00', '06:00'])
    expect(swapped.value).toEqual(['06:00', '22:00'])
    const hints = w.findAll('[data-part="hint"]').map((h) => h.text())
    expect(hints).toEqual(['Next day', 'Swapped'])
  })

  it('OK on the start of a time range reads Next', async () => {
    const w = mountWith('<i-time-range-picker format="HH:mm" />')
    await w.findAll('input')[0]!.trigger('click')
    await flushPromises()
    expect(document.body.querySelector('[data-part="ok"]')!.textContent).toBe('Next')
  })

  it.each([
    ['<i-time-picker v-model="v" format="HH:mm" value-format="HH:mm" />', '10:00', '11:00'],
    ['<i-date-picker v-model="v" show-time format="HH:mm" value-format="HH:mm" />', '10:00', '11:00'],
  ])('%s keeps an unconfirmed time on a press outside, not on Escape', async (tag, before, after) => {
    const v = ref(before)
    const w = mountWith(tag, { v })
    const field = w.get('input')
    await field.trigger('click')
    await flushPromises()
    await click(option('hour', 11))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(v.value).toBe(before)
    await field.trigger('click')
    await flushPromises()
    await click(option('hour', 11))
    await pressOutside()
    expect(v.value).toBe(after)
  })

  it('Now lands on a step of the columns', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 26, 8, 37, 12))
    const v = ref<unknown>(null)
    const w = mountWith('<i-time-picker v-model="v" format="HH:mm" value-format="HH:mm" :minute-step="15" />', { v })
    await w.get('input').trigger('click')
    await flushPromises()
    await click(document.body.querySelector('[data-part="now"]'))
    await click(document.body.querySelector('[data-part="ok"]'))
    expect(v.value).toBe('08:30')
  })

  it('a chosen range marks its days as selected', async () => {
    const v = ref([dayjs('2026-12-10'), dayjs('2026-12-12')])
    const w = mountWith('<i-range-picker v-model="v" />', { v })
    await w.findAll('input')[0]!.trigger('click')
    await flushPromises()
    const selected = (iso: string) => document.body.querySelector(`[data-date="${iso}"]`)!.getAttribute('aria-selected')
    expect(['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'].map(selected)).toEqual(['false', 'true', 'true', 'true', 'false'])
  })
})

describe('cascader', () => {
  const options = [{ value: 'a', label: 'Asia', children: [{ value: 'v', label: 'Vietnam' }] }, { value: 'e', label: 'Europe' }]

  it('describes the input with the chosen path', () => {
    const w = mountWith('<i-cascader :options="options" :model-value="[\'a\', \'v\']" />', { options })
    const text = w.get('[data-part="value-text"]')
    expect(text.text()).toBe('Asia / Vietnam')
    expect(w.get('input').attributes('aria-describedby')).toContain(text.attributes('id'))
  })

  it('scrolls the highlighted row into view', async () => {
    const scrolled: string[] = []
    const original = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this.textContent!.trim())
    }
    const w = mountWith('<i-cascader :options="options" />', { options })
    await w.get('input').trigger('keydown', { key: 'ArrowDown' })
    await flushPromises()
    await w.get('input').trigger('keydown', { key: 'ArrowDown' })
    await flushPromises()
    HTMLElement.prototype.scrollIntoView = original
    expect(scrolled.at(-1)).toBe('Europe')
  })
})
