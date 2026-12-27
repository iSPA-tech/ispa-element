import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { reactive, ref } from 'vue'
import { IForm, IFormItem, IInput, IInputNumber, ISwitch, IspaElement } from '../src/index.ts'
import vi from '../src/locale/vi.ts'

// The rules of a form item with values that are not strings: what the page gets from validate() and what the item shows.
const wrappers: Array<{ unmount(): void }> = []
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})
type FormApi = { validate(names?: unknown[]): Promise<Record<string, unknown>> }
const formRef = ref<FormApi>()
function mountForm(template: string, state: Record<string, unknown>, options?: Record<string, unknown>) {
  const w = mount(
    { components: { IForm, IFormItem, IInput, IInputNumber, ISwitch }, setup: () => ({ formRef, ...state }), template },
    { attachTo: document.body, global: options ? { plugins: [[IspaElement, options] as never] } : {} },
  )
  wrappers.push(w)
  return w
}
const outcome = async () => {
  const result = await formRef.value!.validate().then(
    () => [],
    (failure: { errorFields: Array<{ name: unknown[]; errors: string[] }> }) => failure.errorFields.map(({ name, errors }) => [name.join('.'), errors]),
  )
  await flushPromises()
  return result
}
const shown = () => [...document.querySelectorAll('[data-part="help"] > div')].map((el) => el.textContent)

const values: Array<[string, unknown]> = [
  ['0', 0],
  ['a number', 25],
  ['false', false],
  ['true', true],
  ['a list', ['a', 'b']],
  ['an object', { id: 1 }],
  ['a date', new Date('2026-12-27T00:00:00Z')],
]

describe('a required form item without a type', () => {
  it.each(values)('with a label accepts %s', async (_name, value) => {
    mountForm(`<IForm ref="formRef" :model="model"><IFormItem label="Value" name="value" :rules="[{ required: true, message: 'Needed' }]"><span /></IFormItem></IForm>`, { model: reactive({ value }) })
    expect(await outcome()).toEqual([])
  })
  // The item then names the field by its `name` in the messages.
  it.each(values)('with a name and no label accepts %s', async (_name, value) => {
    mountForm(`<IForm ref="formRef" :model="model"><IFormItem name="value" :rules="[{ required: true, message: 'Needed' }]"><span /></IFormItem></IForm>`, { model: reactive({ value }) })
    expect(await outcome()).toEqual([])
  })
  it.each(values)('with the prop required accepts %s', async (_name, value) => {
    mountForm(`<IForm ref="formRef" :model="model"><IFormItem label="Value" name="value" required><span /></IFormItem></IForm>`, { model: reactive({ value }) })
    expect(await outcome()).toEqual([])
  })
})

describe('the rules of a form', () => {
  it('reach a nested name, and refuse only what is missing', async () => {
    const model = reactive({ price: { amount: 0 as number | undefined, active: false }, tiers: [{ limit: 10 as number | null }] })
    mountForm(
      `<IForm ref="formRef" :model="model">
        <IFormItem label="Amount" :name="['price', 'amount']" :rules="[{ required: true }]"><IInputNumber v-model="model.price.amount" /></IFormItem>
        <IFormItem label="Active" :name="['price', 'active']" :rules="[{ required: true }]"><ISwitch v-model="model.price.active" /></IFormItem>
        <IFormItem label="Limit" :name="['tiers', 0, 'limit']" :rules="[{ required: true }]"><IInputNumber v-model="model.tiers[0].limit" /></IFormItem>
      </IForm>`,
      { model },
    )
    expect(await outcome()).toEqual([])
    model.price.amount = undefined
    model.tiers[0]!.limit = null
    expect(await outcome()).toEqual([['price.amount', ['Please enter Amount']], ['tiers.0.limit', ['Please enter Limit']]])
    expect(shown()).toEqual(['Please enter Amount', 'Please enter Limit'])
  })

  it('can change while the form is open', async () => {
    const model = reactive({ kind: 'percent', amount: 150 })
    const rules = ref<Record<string, unknown>>({ amount: [{ required: true }, { type: 'number', max: 100 }] })
    mountForm(`<IForm ref="formRef" :model="model" :rules="rules"><IFormItem label="Amount" name="amount"><IInputNumber v-model="model.amount" /></IFormItem></IForm>`, { model, rules })
    expect(await outcome()).toEqual([['amount', ['Amount cannot be greater than 100']]])
    rules.value = { amount: [{ required: true }] }
    await flushPromises()
    expect(await outcome()).toEqual([])
    expect(shown()).toEqual([])
    rules.value = {}
    model.amount = undefined as never
    await flushPromises()
    expect(await outcome()).toEqual([])
  })

  it('say what is wrong in the language of the page', async () => {
    const model = reactive({ amount: undefined as number | undefined })
    mountForm(
      `<IForm ref="formRef" :model="model"><IFormItem label="Giá" name="amount" :rules="[{ required: true }, { type: 'number', min: 1 }]"><IInputNumber v-model="model.amount" /></IFormItem></IForm>`,
      { model },
      { t: (key: string, fallback: string) => (vi as Record<string, string>)[key] ?? fallback },
    )
    const text = (key: string, min = '') => (vi as Record<string, string>)[key]!.replace('${label}', 'Giá').replace('${min}', min)
    expect(text('ispa.form.required')).not.toContain('Please')
    expect(await outcome()).toEqual([['amount', [text('ispa.form.required')]]])
    model.amount = 0
    expect(await outcome()).toEqual([['amount', [text('ispa.form.number-min', '1')]]])
    model.amount = 1
    expect(await outcome()).toEqual([])
  })
})
