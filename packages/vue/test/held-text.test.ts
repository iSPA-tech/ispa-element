import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { reactive, ref } from 'vue'
import { IDatePicker, IForm, IFormItem, IRangePicker, IspaElement } from '../src/index.ts'
import { loadDayjs } from '../src/pickers/date-value.ts'

// Text that a picker could not accept, between the picker, its form item and the form. What a browser sends is in packages/gate/src/behaviour.spec.ts.
beforeAll(() => loadDayjs())
const wrappers: Array<{ unmount(): void }> = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

const DATE = 'value-format="YYYY-MM-DD" format="DD/MM/YYYY"'
const FORMAT = 'Use the format DD/MM/YYYY'
function setup(template: string, more: Record<string, unknown> = {}, plugin: Record<string, unknown> = {}) {
  const model = reactive<Record<string, unknown>>({ due: '2026-01-15' })
  const [finish, failed, report] = [vi.fn(), vi.fn(), vi.fn()]
  const w = mount({ components: { IDatePicker, IForm, IFormItem, IRangePicker }, setup: () => ({ model, finish, failed, report, ...more }), template }, { attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
  wrappers.push(w)
  const field = (i = 0) => w.findAll<HTMLInputElement>('input[role="combobox"]')[i]!
  return {
    w, model, finish, failed, report, field,
    async type(text: string, i = 0) {
      await field(i).setValue(text)
      field(i).element.dispatchEvent(new FocusEvent('blur'))
      await flushPromises()
    },
    async submit() {
      w.get('form').element.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))
      await flushPromises()
    },
  }
}
const inForm = (picker = `<IDatePicker v-model="model.due" ${DATE} />`, item = '', form = '') =>
  `<IForm :model="model" ${form} @finish="finish" @finish-failed="failed"><IFormItem name="due" label="Due" ${item}>${picker}</IFormItem></IForm>`

describe('text that a picker could not accept', () => {
  it('refused while the submit waits for a rule: the submit is refused too', async () => {
    const answers: Array<() => void> = []
    const rules = [{ validator: () => new Promise<void>((resolve) => answers.push(resolve)) }]
    const f = setup(inForm(undefined, ':rules="rules"'), { rules })
    await f.submit()
    expect(answers).toHaveLength(1)
    await f.type('31/02/2027')
    answers.forEach((answer) => answer())
    await flushPromises()
    expect(f.finish).not.toHaveBeenCalled()
    expect(f.failed).toHaveBeenCalledTimes(1)
    expect(f.failed.mock.calls[0]![0]).toMatchObject({ outOfDate: false, errorFields: [{ name: ['due'], errors: [FORMAT] }] })
  })

  it('the error summary lists it, and the row goes when the text is corrected', async () => {
    const f = setup(inForm(undefined, '', 'error-summary'))
    await f.type('soon')
    await f.submit()
    expect(f.w.get('[data-part="summary"]').text()).toContain(`Due: ${FORMAT}`)
    await f.type('16/01/2026')
    expect(f.w.find('[data-part="summary"]').exists()).toBe(false)
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ due: '2026-01-16' })
  })

  it('a picker that is taken away, or that the page disables, no longer holds the submit; a form disabled while it saves still does', async () => {
    for (const end of ['gone', 'off'] as const) {
      const [gone, off, saving] = [ref(false), ref(false), ref(false)]
      const f = setup(inForm(`<IDatePicker v-if="!gone" v-model="model.due" ${DATE} :disabled="off" @text-error="report" />`, '', ':disabled="saving"'), { gone, off, saving })
      await f.type('soon')
      saving.value = true
      await flushPromises()
      await f.submit()
      expect(f.finish).not.toHaveBeenCalled()
      ;(end === 'gone' ? gone : off).value = true
      await flushPromises()
      expect(f.report.mock.calls).toEqual([[FORMAT], ['']])
      await f.submit()
      expect(f.finish).toHaveBeenCalledWith({ due: '2026-01-15' })
    }
  })

  it('a value that the page writes takes the place of the text', async () => {
    const f = setup(inForm())
    await f.type('soon')
    f.model.due = '2026-02-01'
    await flushPromises()
    expect(f.field().element.value).toBe('01/02/2026')
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ due: '2026-02-01' })
  })

  it('a rule that validates the form as the date changes reads the text once', async () => {
    const form = ref<{ validate: () => Promise<unknown> }>()
    const change = vi.fn()
    let asked = false
    const rules = [{ trigger: 'change', validator: () => { if (!asked) void form.value!.validate(); asked = true; return true } }]
    const f = setup(inForm(`<IDatePicker v-model="model.due" ${DATE} @change="change" />`, ':rules="rules" validate-trigger="change"', 'ref="form"'), { form, change, rules })
    await f.field().setValue('16/01/2026')
    await f.submit()
    expect(change).toHaveBeenCalledTimes(1)
    expect(f.finish).toHaveBeenCalledTimes(1)
    expect(f.finish).toHaveBeenCalledWith({ due: '2026-01-16' })
  })

  it('a page that does not take the new value gets it once, and the field shows the value again', async () => {
    const change = vi.fn()
    const f = setup(`<IDatePicker model-value="2026-01-15" ${DATE} @change="change" @text-error="report" />`, { change })
    await f.type('16/01/2026')
    expect(change).toHaveBeenCalledTimes(1)
    expect(f.field().element.value).toBe('15/01/2026')
    expect(f.report).not.toHaveBeenCalled()
  })

  it('inside the form item of the page (`formField`) the browser is told, as outside of a form item', async () => {
    const field = { onFieldChange: vi.fn(), onFieldBlur: vi.fn() }
    const f = setup(`<form><IDatePicker v-model="model.due" ${DATE} /></form>`, {}, { formField: () => field })
    await f.type('soon')
    expect(f.field().element.validationMessage).toBe(FORMAT)
    await f.type('')
    expect(f.model.due).toBeNull()
    expect(f.field().element.validationMessage).toBe('')
  })

  it('range: the row of buttons in the panel cannot commit the old value of an end whose text was refused', async () => {
    const f = setup(inForm(`<IRangePicker v-model="model.due" ${DATE} />`))
    f.model.due = ['2026-01-10', '2026-01-20']
    await flushPromises()
    await f.type('soon', 0)
    await f.field(1).trigger('click')
    await flushPromises()
    document.querySelector<HTMLElement>('[data-date="2026-01-25"]')!.click()
    await flushPromises()
    expect(f.model.due).toEqual(['2026-01-10', '2026-01-20'])
    expect(f.field(0).element.value).toBe('soon')
    await f.submit()
    expect(f.finish).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(f.field(0).element)
  })
})
