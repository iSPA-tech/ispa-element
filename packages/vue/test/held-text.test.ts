import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { KeepAlive, reactive, ref } from 'vue'
import { IDatePicker, IForm, IFormItem, IRangePicker, ITimePicker, ITimeRangePicker, IspaElement } from '../src/index.ts'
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
  const w = mount({ components: { IDatePicker, IForm, IFormItem, IRangePicker, ITimePicker, ITimeRangePicker, KeepAlive }, setup: () => ({ model, finish, failed, report, ...more }), template }, { attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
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

const RANGE = `<IRangePicker v-model="model.due" ${DATE} @text-error="report" />`
const TIMES = '<ITimeRangePicker v-model="model.due" value-format="HH:mm" format="HH:mm" />'
/** A time in the open panel. */
const pickTime = async (unit: 'hour' | 'minute', value: number) => {
  document.querySelectorAll<HTMLElement>(`[data-column="${unit}"] [data-value="${value}"]`)[0]!.click()
  await flushPromises()
}
const pickDay = async (day: string) => {
  document.querySelector<HTMLElement>(`[data-date="${day}"]`)!.click()
  await flushPromises()
}
async function withValue(template: string, due: unknown, more = {}) {
  const f = setup(template, more)
  f.model.due = due
  await flushPromises()
  return f
}

describe('what the fields show is what a form sends', () => {
  it.each([
    ['range', RANGE, ['2026-01-10', '2026-01-20'], 'Enter both dates'],
    ['time range', TIMES, ['08:00', '17:00'], 'Enter both times'],
  ])('%s: an end that was emptied beside a filled one is refused, and emptying both clears the value', async (_, picker, due, message) => {
    for (const i of [0, 1]) {
      const f = await withValue(inForm(picker), due)
      await f.type('', i)
      await f.submit()
      expect(f.finish).not.toHaveBeenCalled()
      expect(f.failed.mock.calls[0]![0].errorFields).toEqual([{ name: ['due'], errors: [message], warnings: [] }])
      expect(f.field(i).element.value).toBe('')
      expect(f.model.due).toEqual(due)
      await f.type('', 1 - i)
      await f.submit()
      expect(f.finish).toHaveBeenCalledWith({ due: null })
    }
  })

  it('range: Enter in an emptied end refuses it too, and Escape brings the date back', async () => {
    const f = await withValue(inForm(RANGE), ['2026-01-10', '2026-01-20'])
    await f.field(1).setValue('')
    await f.field(1).trigger('keydown', { key: 'Enter' })
    expect(f.report).toHaveBeenLastCalledWith('Enter both dates')
    await f.field(1).trigger('keydown', { key: 'Escape' })
    expect(f.field(1).element.value).toBe('20/01/2026')
    expect(f.report).toHaveBeenLastCalledWith('')
  })

  it('range without allowClear and without a value: emptying the typed start takes it back', async () => {
    const f = await withValue(inForm(`<IRangePicker v-model="model.due" ${DATE} :allow-clear="false" />`), null)
    await f.type('10/01/2026', 0)
    await f.type('', 0)
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ due: null })
  })

  it('time range: a time chosen in the open panel is sent, as the fields show it', async () => {
    const f = await withValue(inForm(TIMES), ['08:00', '17:00'])
    await f.field(0).trigger('click')
    await flushPromises()
    await pickTime('hour', 9)
    expect(f.field(0).element.value).toBe('09:00')
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ due: ['09:00', '17:00'] })
  })

  it('range: a new start in the open panel is not sent as the old pair', async () => {
    const f = await withValue(inForm(RANGE), ['2026-01-10', '2026-01-20'])
    await f.field(0).trigger('click')
    await flushPromises()
    await pickDay('2026-01-12')
    expect([f.field(0).element.value, f.field(1).element.value]).toEqual(['12/01/2026', ''])
    await f.submit()
    expect(f.finish).not.toHaveBeenCalled()
    expect(f.failed.mock.calls[0]![0].errorFields[0].errors).toEqual(['Enter both dates'])
  })

  it('time range with autoSwap: a typed start and then an end from the panel are the pair that a press on Save sends', async () => {
    const f = await withValue(inForm(TIMES.replace('/>', 'auto-swap />')), ['08:00', '10:00'])
    await f.field(0).trigger('click')
    await flushPromises()
    await f.field(0).setValue('20:00')
    await f.field(0).trigger('keydown', { key: 'Enter' })
    await f.field(1).trigger('click')
    await flushPromises()
    await pickTime('hour', 22)
    expect([f.field(0).element.value, f.field(1).element.value]).toEqual(['20:00', '22:00'])
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await flushPromises()
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ due: ['20:00', '22:00'] })
  })

  it('range with a time: a typed start after the end and then an hour of the end from the panel are sent as shown', async () => {
    const f = await withValue(inForm('<IRangePicker v-model="model.due" show-time value-format="YYYY-MM-DD HH:mm:ss" />'), ['2026-01-10 00:00:00', '2026-01-20 00:00:00'])
    await f.field(0).trigger('click')
    await flushPromises()
    await f.field(0).setValue('2026-01-25 00:00:00')
    await f.field(0).trigger('keydown', { key: 'Enter' })
    await f.field(1).trigger('click')
    await flushPromises()
    await pickTime('hour', 8)
    expect(f.field(1).element.value).toBe('2026-01-20 08:00:00')
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await flushPromises()
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ due: ['2026-01-20 08:00:00', '2026-01-25 00:00:00'] })
  })

  it('range: a value that the page writes while the panel is open is not replaced by the one before', async () => {
    const f = await withValue(inForm(RANGE), ['2026-01-10', '2026-01-20'])
    await f.field(0).trigger('click')
    await flushPromises()
    f.model.due = ['2026-02-01', '2026-02-05']
    await flushPromises()
    expect(f.field(0).element.value).toBe('01/02/2026')
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ due: ['2026-02-01', '2026-02-05'] })
  })

  it('range: the text of the value is the value, with the time that the field does not show', async () => {
    const due = () => [new Date(2026, 0, 10, 14, 30), new Date(2026, 0, 20, 9, 15)]
    const f = await withValue(inForm('<IRangePicker v-model="model.due" format="DD/MM/YYYY" />'), due())
    await f.type('10/01/202', 0)
    await f.type('10/01/2026', 0)
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ due: due() })
  })

  it.each([
    ['that disabledDate blocks now', `<IRangePicker v-model="model.due" ${DATE} :disabled-date="() => true" />`, ['2026-01-10', '2026-01-20']],
    ['of a week, which nobody can type', '<IRangePicker v-model="model.due" picker="week" value-format="YYYY-MM-DD" />', ['2026-01-05', '2026-01-19']],
  ])('range: the text of a value %s is accepted again', async (_, picker, due) => {
    const f = await withValue(inForm(picker), due)
    const text = f.field(0).element.value
    await f.type('slip', 0)
    await f.type(text, 0)
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ due })
  })

  it('what the format does not show comes from the value: the year of a day and a month, the day of a time', async () => {
    const date = await withValue(inForm('<IDatePicker v-model="model.due" format="D MMM" />'), new Date(2024, 4, 5))
    await date.type('6 May')
    expect(date.model.due).toEqual(new Date(2024, 4, 6))
    const time = await withValue(inForm('<ITimePicker v-model="model.due" format="HH:mm" />'), new Date(2024, 4, 5, 10))
    await time.type('11:00')
    expect(time.model.due).toEqual(new Date(2024, 4, 5, 11))
    const range = await withValue(inForm('<IRangePicker v-model="model.due" format="D MMM" />'), [new Date(2023, 4, 5), new Date(2024, 4, 5)])
    await range.type('6 May', 0)
    await range.type('7 May', 1)
    expect(range.model.due).toEqual([new Date(2023, 4, 6), new Date(2024, 4, 7)])
    const times = await withValue(inForm('<ITimeRangePicker v-model="model.due" format="HH:mm" />'), [new Date(2024, 4, 5, 10), new Date(2024, 4, 6, 12)])
    await times.type('11:00', 0)
    expect(times.model.due).toEqual([new Date(2024, 4, 5, 11), new Date(2024, 4, 6, 12)])
  })

  it('without a value a typed time is of today', async () => {
    const f = await withValue(inForm('<ITimePicker v-model="model.due" format="HH:mm" />'), null)
    await f.type('11:00')
    const now = new Date()
    expect((f.model.due as { toDate(): Date }).toDate()).toEqual(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11))
  })

  it('range: an end that the page disables and that is empty stays empty when the start is typed', async () => {
    const f = await withValue(inForm(`<IRangePicker v-model="model.due" ${DATE} :disabled="[false, true]" />`), ['2026-01-10', null])
    await f.type('12/01/2026', 0)
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ due: ['2026-01-12', null] })
    const times = await withValue(inForm(TIMES.replace('/>', ':disabled="[true, false]" />')), [null, '17:00'])
    await times.type('18:00', 1)
    await times.submit()
    expect(times.finish).toHaveBeenCalledWith({ due: [null, '18:00'] })
  })

  it('a picker that the page disables shows the value that is sent', async () => {
    const off = ref(false)
    const f = setup(inForm(`<IDatePicker v-model="model.due" ${DATE} :disabled="off" />`), { off })
    await f.type('31/02/2027')
    off.value = true
    await flushPromises()
    expect(f.field().element.value).toBe('15/01/2026')
    const range = await withValue(inForm(`<IRangePicker v-model="model.due" ${DATE} :disabled="off" />`), ['2026-01-10', '2026-01-20'], { off })
    off.value = false
    await flushPromises()
    await range.type('soon', 1)
    off.value = true
    await flushPromises()
    expect(range.field(1).element.value).toBe('20/01/2026')
  })

  it.each([
    ['date', `<IDatePicker :key="1" :model-value="day()" format="DD/MM/YYYY" :placeholder="more" />`],
    ['time', `<ITimePicker :model-value="day()" format="HH:mm" :placeholder="more" />`],
    ['range', `<IRangePicker :model-value="[day(), day()]" format="DD/MM/YYYY" :placeholder="[more]" />`],
    ['time range', `<ITimeRangePicker :model-value="[day(), day()]" format="HH:mm" :placeholder="[more]" />`],
  ])('%s: text that is being typed stays when the page renders the same value again', async (_, picker) => {
    const more = ref('a')
    const f = setup(picker, { more, day: () => new Date(2026, 0, 15, 10) })
    await f.field().setValue('16/0')
    more.value = 'b'
    await flushPromises()
    expect(f.field().element.placeholder).toBe('b')
    expect(f.field().element.value).toBe('16/0')
  })
})

describe('a form that the browser sends', () => {
  /** What the page's own handler finds in the hidden field, at each submit that reaches it. */
  function page(inner: string, more: Record<string, unknown> = {}) {
    const seen: Array<{ due: FormDataEntryValue[]; by: string | undefined }> = []
    const onSubmit = (event: SubmitEvent) => {
      event.preventDefault()
      seen.push({ due: new FormData(event.target as HTMLFormElement).getAll('due'), by: (event.submitter as HTMLElement | null)?.id })
    }
    const f = setup(`<form @submit="onSubmit">${inner}<input v-for="one in [].concat(model.due ?? [])" type="hidden" name="due" :value="one"><button id="save">Save</button><button id="draft" formnovalidate>Draft</button></form>`, { onSubmit, ...more })
    return { ...f, seen, form: f.w.get('form').element as HTMLFormElement }
  }
  const PICKER = `<IDatePicker v-model="model.due" ${DATE} @text-error="report" />`

  it.each(['save', 'draft', undefined])('a date that is still being typed is sent once, by the same button (%s)', async (by) => {
    const f = page(PICKER)
    await f.field().setValue('16/01/2026')
    by ? f.w.get<HTMLButtonElement>(`#${by}`).element.click() : f.form.requestSubmit()
    await flushPromises()
    expect(f.seen).toEqual([{ due: ['2026-01-16'], by }])
  })

  it('a function of the page that throws while the text is read: nothing is sent, and the next submit works', async () => {
    let broken = true
    const blocked = () => {
      if (broken) throw new Error('page')
      return false
    }
    const f = page(`<IDatePicker v-model="model.due" ${DATE} :disabled-date="blocked" />`, { blocked })
    await f.field().setValue('16/01/2026')
    const thrown = vi.fn((event: ErrorEvent) => event.preventDefault())
    window.addEventListener('error', thrown)
    f.form.requestSubmit()
    await flushPromises()
    window.removeEventListener('error', thrown)
    expect(thrown).toHaveBeenCalledOnce()
    expect(f.seen).toEqual([])
    broken = false
    f.form.requestSubmit()
    await flushPromises()
    expect(f.seen).toEqual([{ due: ['2026-01-16'], by: undefined }])
  })

  it('a time chosen in the open panel of a range is sent as the fields show it', async () => {
    const f = page('<ITimeRangePicker v-model="model.due" value-format="HH:mm" format="HH:mm" />')
    f.model.due = ['08:00', '17:00']
    await flushPromises()
    await f.field(0).trigger('click')
    await flushPromises()
    await pickTime('hour', 9)
    f.form.requestSubmit()
    await flushPromises()
    expect(f.seen).toEqual([{ due: ['09:00', '17:00'], by: undefined }])
  })

  it('two pickers with text, and a second submit before the page has rendered: one submit with both dates', async () => {
    const f = page(`${PICKER}<IDatePicker v-model="model.end" ${DATE} /><input type="hidden" name="due" :value="model.end">`)
    await f.field(0).setValue('16/01/2026')
    await f.field(1).setValue('17/01/2026')
    f.form.requestSubmit()
    f.w.get<HTMLButtonElement>('#save').element.click()
    await flushPromises()
    expect(f.seen).toEqual([{ due: ['2026-01-17', '2026-01-16'], by: 'save' }])
  })

  it('a page that submits as the date changes sends it once', async () => {
    const f = page(`<IDatePicker v-model="model.due" ${DATE} @change="$event && $refs.input.form.requestSubmit()" /><input ref="input">`)
    await f.field().setValue('16/01/2026')
    f.form.requestSubmit()
    await flushPromises()
    expect(f.seen).toEqual([{ due: ['2026-01-16'], by: undefined }])
  })

  it('a page that does not take the new values gets one submit, also with the panel open', async () => {
    const [first, second] = [vi.fn(), vi.fn()]
    const f = page(`<IDatePicker model-value="2026-01-15" ${DATE} @change="first" /><ITimeRangePicker :model-value="['08:00', '17:00']" value-format="HH:mm" format="HH:mm" @change="second" />`, { first, second })
    await f.field(1).trigger('click')
    await flushPromises()
    await pickTime('hour', 9)
    await f.field(0).setValue('16/01/2026')
    f.form.requestSubmit()
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(f.seen).toHaveLength(1)
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1])
  })

  it.each(['the form', 'the picker', 'the button'])('nothing is sent when %s is gone by then', async (what) => {
    const gone = ref(false)
    const seen = vi.fn((event: Event) => event.preventDefault())
    const picker = `<IDatePicker ${what === 'the picker' ? 'v-if="!gone"' : ''} v-model="model.due" ${DATE} @change="gone = true" />`
    const f = setup(`<div><form ${what === 'the form' ? 'v-if="!gone"' : ''} @submit="seen">${picker}<button ${what === 'the button' ? 'v-if="!gone"' : ''}>Save</button></form></div>`, { gone, seen })
    await f.field().setValue('16/01/2026')
    f.w.get<HTMLButtonElement>('form > button').element.click()
    await flushPromises()
    expect(f.model.due).toBe('2026-01-16')
    expect(seen).not.toHaveBeenCalled()
  })

  it('a refused text beside a new date stops the submit for good', async () => {
    const f = page(`${PICKER}<IDatePicker v-model="model.end" ${DATE} />`)
    await f.field(0).setValue('16/01/2026')
    await f.field(1).setValue('soon')
    f.form.requestSubmit()
    await flushPromises()
    expect(f.seen).toEqual([])
    expect(document.activeElement).toBe(f.field(1).element)
  })

  it('a picker that KeepAlive holds back stops the submit and says why again, because nothing shows it', async () => {
    const step = ref(1)
    // The browser asks only the inputs of the page, so it stops nothing here.
    const Step = { components: { IDatePicker }, emits: ['report'], template: `<IDatePicker model-value="2026-01-15" ${DATE} @text-error="$emit('report', $event)" />` }
    const f = page('<KeepAlive><component :is="step === 1 ? Step : \'p\'" @report="report" /></KeepAlive>', { step, Step })
    await f.type('soon')
    expect(f.report.mock.calls).toEqual([[FORMAT]])
    step.value = 2
    await flushPromises()
    f.form.requestSubmit()
    await flushPromises()
    expect(f.seen).toEqual([])
    expect(f.report.mock.calls).toEqual([[FORMAT], [FORMAT]])
  })
})

describe('the form and its pickers', () => {
  it('validate() asks a picker in an item without a name and one without an item, but not for named fields only', async () => {
    const form = ref<{ validate: (names?: string[]) => Promise<unknown> }>()
    for (const picker of [`<IFormItem label="Due"><IDatePicker v-model="model.due" ${DATE} /></IFormItem>`, `<IDatePicker v-model="model.due" ${DATE} />`]) {
      const f = setup(`<IForm ref="form" :model="model" @finish="finish"><IFormItem name="title"><input /></IFormItem>${picker}</IForm>`, { form })
      await f.field().setValue('31/02/2027')
      await expect(form.value!.validate(['title'])).resolves.toBeTruthy()
      await expect(form.value!.validate()).rejects.toMatchObject({ outOfDate: false, errorFields: [{ name: [], errors: [FORMAT], warnings: [] }] })
      expect(f.field().element.getAttribute('aria-invalid')).toBe('true')
      await f.field().setValue('16/01/2026')
      await expect(form.value!.validate()).resolves.toBeTruthy()
      expect(f.model.due).toBe('2026-01-16')
      f.w.unmount()
      wrappers.length = 0
    }
  })

  it('the answer of a server does not take the focus from somebody who types a date', async () => {
    const form = ref<{ setFieldErrors: (errors: object, values?: object) => unknown }>()
    const f = setup(`<IForm ref="form" :model="model" @finish="finish"><IFormItem name="title"><input id="title" /></IFormItem><IFormItem name="due"><IDatePicker v-model="model.due" ${DATE} /></IFormItem></IForm>`, { form })
    f.field().element.focus()
    await f.submit()
    await f.field().setValue('16/0')
    form.value!.setFieldErrors({ title: 'Taken' }, f.finish.mock.calls[0]![0])
    await flushPromises()
    expect(document.activeElement).toBe(f.field().element)
    expect(f.field().element.value).toBe('16/0')
  })

  it('the error of a server about the old date is not shown beside the refusal of the new text', async () => {
    const form = ref<{ setFieldErrors: (errors: object) => unknown }>()
    const f = setup(inForm(undefined, '', 'ref="form"'), { form })
    form.value!.setFieldErrors({ due: 'Too early' })
    await flushPromises()
    expect(f.w.text()).toContain('Too early')
    await f.type('31/02/2027')
    expect(f.w.get('[data-part="control"]').text()).not.toContain('Too early')
    await f.field().trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(f.w.text()).toContain('Too early')
  })

  it('a refused field that cannot take the focus leaves it to the next error', async () => {
    const rules = [{ required: true }]
    const f = setup(`<IForm :model="model" @finish="finish" @finish-failed="failed"><IFormItem name="due"><IDatePicker v-model="model.due" ${DATE} /></IFormItem><IFormItem name="title" :rules="rules"><input id="title" /></IFormItem></IForm>`, { rules })
    await f.type('soon')
    // What the browser does with a field in a hidden tab.
    f.field().element.focus = () => {}
    await f.submit()
    expect(f.failed).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(f.w.get('#title').element)
  })
})

describe('a validate() that is no submit, while somebody types a date', () => {
  const place = (named: boolean, field: string) => `<IForm ref="form" :model="model" @finish="finish">${named ? `<IFormItem name="due">${field}</IFormItem>` : field}</IForm>`
  const TYPED = [
    ['a date', `<IDatePicker v-model="model.due" ${DATE} />`, '2026-01-15', '16/0', '16/01/2027', '2027-01-16'],
    ['a time', '<ITimePicker v-model="model.due" value-format="HH:mm" format="HH:mm" />', '08:00', '1', '17:30', '17:30'],
    ['a range', `<IRangePicker v-model="model.due" ${DATE} />`, ['2026-01-10', '2026-01-20'], '05/0', '05/01/2026', ['2026-01-05', '2026-01-20']],
    ['a range of times', TIMES, ['08:00', '17:00'], '0', '07:30', ['07:30', '17:00']],
  ] as const
  it.each(TYPED.flatMap((one) => [true, false].map((named) => [...one, named] as const)))('leaves %s as it is typed, and leaving the field or a submit reads it', async (_name, field, value, half, text, next, named) => {
    const form = ref<{ validate: () => Promise<unknown> }>()
    const f = setup(place(named, field), { form })
    f.model.due = value
    await flushPromises()
    f.field().element.focus()
    for (const typed of [half, text]) {
      await f.field().setValue(typed)
      await expect(form.value!.validate()).resolves.toBeTruthy()
      await flushPromises()
      expect([f.field().element.value, f.model.due]).toEqual([typed, value])
      expect(f.field().element.getAttribute('aria-invalid')).toBeNull()
    }
    await f.submit()
    expect(f.model.due).toEqual(next)
    expect(f.finish).toHaveBeenCalledTimes(1)
  })

  it('leaves a choice alone that somebody makes in the open panel', async () => {
    const form = ref<{ validate: () => Promise<unknown> }>()
    const f = setup(place(true, `<IRangePicker v-model="model.due" ${DATE} />`), { form })
    f.model.due = ['2026-01-10', '2026-01-20']
    await flushPromises()
    await f.field().trigger('click')
    await flushPromises()
    const day = document.querySelector<HTMLElement>('[data-date="2026-01-12"]')!
    day.focus()
    day.click()
    await flushPromises()
    expect(document.getElementById(f.field().element.getAttribute('aria-controls')!)!.contains(document.activeElement)).toBe(true)
    await expect(form.value!.validate()).resolves.toBeTruthy()
    await flushPromises()
    expect(f.field().element.getAttribute('aria-invalid')).toBeNull()
    document.querySelector<HTMLElement>('[data-date="2026-01-14"]')!.click()
    await flushPromises()
    expect(f.model.due).toEqual(['2026-01-12', '2026-01-14'])
  })

  it('refuses text again that was refused before, also with the focus back in the field', async () => {
    const form = ref<{ validate: () => Promise<unknown> }>()
    const f = setup(place(true, `<IDatePicker v-model="model.due" ${DATE} />`), { form })
    await f.type('soon')
    f.field().element.focus()
    await expect(form.value!.validate()).rejects.toMatchObject({ errorFields: [{ name: ['due'], errors: [FORMAT] }] })
  })
})

describe('refused text in a fieldset that the page disables', () => {
  it.each([
    ['in a named item', (picker: string) => `<IForm ref="form" :model="model" @finish="finish"><fieldset :disabled="off"><IFormItem name="due">${picker}</IFormItem></fieldset></IForm>`],
    ['beside the items', (picker: string) => `<IForm ref="form" :model="model" @finish="finish"><fieldset :disabled="off">${picker}</fieldset></IForm>`],
    ['in a plain form', (picker: string) => `<form @submit.prevent="finish"><fieldset :disabled="off">${picker}</fieldset></form>`],
  ])('takes no part, %s, until the fieldset is enabled again', async (_name, page) => {
    const [form, off] = [ref<{ validate: () => Promise<unknown> }>(), ref(false)]
    const f = setup(page(`<IDatePicker v-model="model.due" ${DATE} />`), { form, off })
    await f.type('soon')
    await f.submit()
    expect(f.finish).not.toHaveBeenCalled()
    off.value = true
    await flushPromises()
    if (form.value) await expect(form.value.validate()).resolves.toBeTruthy()
    await f.submit()
    expect(f.finish).toHaveBeenCalledTimes(1)
    off.value = false
    await flushPromises()
    await f.submit()
    expect(f.finish).toHaveBeenCalledTimes(1)
  })
})
