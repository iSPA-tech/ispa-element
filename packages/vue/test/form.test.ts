import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, nextTick, reactive, ref } from 'vue'
import { IAutoComplete, ICascader, ICheckbox, ICheckboxGroup, IChipGroup, IColorInput, IForm, IFormItem, IInput, IInputNumber, IOtpInput, IRadioGroup, IRate, ISelect, ISlider, ISwitch, ITextarea, IUpload, IspaElement, Form } from '../src/index.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})
function mountForm(template: string, setup: () => Record<string, unknown>) {
  const w = mount({ components: { IForm, IFormItem, IInput }, setup, template }, { attachTo: document.body })
  wrappers.push(w)
  return w
}
type FormApi = {
  validate(names?: unknown[]): Promise<Record<string, unknown>>
  validateFields(names?: unknown[]): Promise<Record<string, unknown>>
  resetFields(names?: unknown[]): void
  clearValidate(names?: unknown[]): void
}
const settle = async () => {
  await flushPromises()
  await new Promise((r) => setTimeout(r, 0))
  await flushPromises()
}

describe('IForm', () => {
  it('form matches its contract', () => {
    expectContract(IForm, 'form')
    expectContract(IFormItem, 'form-item')
  })

  it('nested name paths', async () => {
    const model = reactive({ title: 'Hello', address: { city: '' as string, street: 'Main' } })
    const formRef = ref<FormApi>()
    mountForm(
      `<IForm ref="formRef" :model="model" :rules="{ title: [{ required: true }] }">
        <IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem>
        <IFormItem label="City" :name="['address', 'city']" :rules="[{ required: true, message: 'City is needed' }]"><IInput v-model="model.address.city" /></IFormItem>
        <IFormItem label="Street" :name="['address', 'street']"><IInput v-model="model.address.street" /></IFormItem>
      </IForm>`,
      () => ({ model, formRef }),
    )
    // The item gives its control the 0.x id from the path, and the label points at it.
    const city = document.getElementById('form_item_address_city') as HTMLInputElement
    expect(city).not.toBeNull()
    expect(document.querySelector('label[for="form_item_address_city"]')!.textContent).toContain('City')

    model.address.city = 'Huế'
    await expect(formRef.value!.validateFields()).resolves.toEqual({ title: 'Hello', address: { city: 'Huế', street: 'Main' } })
    // A list of names: only those, in the model's shape.
    await expect(formRef.value!.validate([['address', 'city']])).resolves.toEqual({ address: { city: 'Huế' } })
  })

  it('rejects with errorFields', async () => {
    const model = reactive({ title: '', address: { city: 'hu' }, note: '' })
    const formRef = ref<FormApi>()
    mountForm(
      `<IForm ref="formRef" :model="model">
        <IFormItem label="Title" name="title" required><IInput v-model="model.title" /></IFormItem>
        <IFormItem label="City" :name="['address', 'city']" :rules="[{ pattern: /^[A-Z]/, message: 'Starts with a capital' }, { min: 3, message: 'Too short', warningOnly: true }]"><IInput v-model="model.address.city" /></IFormItem>
        <IFormItem label="Note" name="note"><IInput v-model="model.note" /></IFormItem>
      </IForm>`,
      () => ({ model, formRef }),
    )
    const failure = await formRef.value!.validateFields().catch((e: unknown) => e)
    expect(failure).toEqual({
      values: { title: '', address: { city: 'hu' }, note: '' },
      errorFields: [
        { name: ['title'], errors: ['Please enter Title'], warnings: [] },
        { name: ['address', 'city'], errors: ['Starts with a capital'], warnings: ['Too short'] },
      ],
      outOfDate: false,
    })
    await nextTick()
    const help = [...document.querySelectorAll('[data-part="help"] > div')].map((el) => el.textContent)
    expect(help).toEqual(['Please enter Title', 'Starts with a capital'])
  })

  it('async rule pending state', async () => {
    const model = reactive({ code: 'taken' })
    let finish!: (reason?: string) => void
    const validator = () => new Promise<void>((resolve, reject) => (finish = (reason) => (reason ? reject(reason) : resolve())))
    const formRef = ref<FormApi>()
    mountForm(
      `<IForm ref="formRef" :model="model">
        <IFormItem label="Code" name="code" :rules="[{ validator }]"><IInput v-model="model.code" /></IFormItem>
      </IForm>`,
      () => ({ model, formRef, validator }),
    )
    const pending = formRef.value!.validateFields().catch((e: unknown) => e)
    await nextTick()
    const item = document.querySelector('.i-form-item')!
    expect(item.getAttribute('data-status')).toBe('validating')
    finish('This code is in use')
    const failure = (await pending) as { errorFields: Array<{ errors: string[] }> }
    expect(failure.errorFields[0]!.errors).toEqual(['This code is in use'])
    await nextTick()
    expect(item.getAttribute('data-status')).toBe('error')

    // A newer run makes the older one out of date.
    const first = formRef.value!.validateFields().catch((e: unknown) => e)
    const resolveFirst = finish
    const second = formRef.value!.validateFields()
    const resolveSecond = finish
    resolveFirst('stale')
    resolveSecond()
    expect(((await first) as { outOfDate: boolean }).outOfDate).toBe(true)
    await expect(second).resolves.toEqual({ code: 'taken' })
  })

  it('resetFields restores initial model', async () => {
    const model = reactive({ title: 'Start', tags: ['a'], address: { city: 'Hà Nội' } })
    const formRef = ref<FormApi>()
    mountForm(
      `<IForm ref="formRef" :model="model">
        <IFormItem label="Title" name="title" :rules="[{ required: true }]"><IInput v-model="model.title" /></IFormItem>
        <IFormItem label="Tags" name="tags"><span /></IFormItem>
        <IFormItem label="City" :name="['address', 'city']"><IInput v-model="model.address.city" /></IFormItem>
      </IForm>`,
      () => ({ model, formRef }),
    )
    const input = document.getElementById('form_item_title') as HTMLInputElement
    input.value = ''
    input.dispatchEvent(new Event('input'))
    input.dispatchEvent(new Event('blur'))
    await settle()
    expect(document.querySelector('[data-part="help"] > div')?.textContent).toBe('Please enter Title')
    model.tags.push('b')
    model.address.city = 'Huế'
    formRef.value!.resetFields()
    await settle()
    expect(model).toEqual({ title: 'Start', tags: ['a'], address: { city: 'Hà Nội' } })
    // The reset does not validate the values it writes, and the message is gone.
    expect(document.querySelector('[data-part="help"] > div')).toBeNull()
    expect(input.value).toBe('Start')
  })

  it('trigger change vs blur', async () => {
    const model = reactive({ email: '' })
    mountForm(
      `<IForm :model="model">
        <IFormItem label="Email" name="email" :rules="[{ required: true, message: 'Required' }, { type: 'email', message: 'Not an email', trigger: 'blur' }]">
          <IInput v-model="model.email" />
        </IFormItem>
      </IForm>`,
      () => ({ model }),
    )
    const input = document.getElementById('form_item_email') as HTMLInputElement
    const messages = () => [...document.querySelectorAll('[data-part="help"] > div')].map((el) => el.textContent)
    input.value = 'abc'
    input.dispatchEvent(new Event('input'))
    await settle()
    // On change only the rule without a trigger runs: the email rule waits for blur.
    expect(messages()).toEqual([])
    input.dispatchEvent(new Event('blur'))
    await settle()
    expect(messages()).toEqual(['Not an email'])
    input.value = ''
    input.dispatchEvent(new Event('input'))
    await settle()
    expect(messages()).toEqual(['Required'])
  })

  it('required star and aria-invalid', async () => {
    const model = reactive({ title: '', note: '' })
    const formRef = ref<FormApi>()
    mountForm(
      `<IForm ref="formRef" :model="model" :rules="{ title: { required: true } }">
        <IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem>
        <IFormItem label="Note" name="note"><IInput v-model="model.note" /></IFormItem>
        <IFormItem label="Star only" required><span /></IFormItem>
      </IForm>`,
      () => ({ model, formRef }),
    )
    const items = [...document.querySelectorAll('.i-form-item')]
    const star = (i: number) => items[i]!.querySelector('[data-part="required"]')
    expect(star(0)?.textContent).toBe('*')
    expect(star(0)?.getAttribute('aria-hidden')).toBe('true')
    expect(star(1)).toBeNull()
    expect(star(2)).not.toBeNull()
    const title = document.getElementById('form_item_title')!
    expect(title.getAttribute('aria-invalid')).not.toBe('true')
    await formRef.value!.validateFields().catch(() => {})
    await nextTick()
    expect(title.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById('form_item_note')!.getAttribute('aria-invalid')).not.toBe('true')
    formRef.value!.clearValidate()
    await nextTick()
    expect(title.getAttribute('aria-invalid')).not.toBe('true')
  })

  it('first error focused on submit', async () => {
    const model = reactive({ title: 'Kept', city: '', zip: '' })
    const finished: unknown[] = []
    const failed: unknown[] = []
    mountForm(
      `<IForm :model="model" layout="vertical" @finish="(v) => finished.push(v)" @finish-failed="(i) => failed.push(i)">
        <IFormItem label="Title" name="title" required><IInput v-model="model.title" /></IFormItem>
        <IFormItem label="City" name="city" required><IInput v-model="model.city" /></IFormItem>
        <IFormItem label="Zip" name="zip" required><IInput v-model="model.zip" /></IFormItem>
        <button type="submit">Save</button>
      </IForm>`,
      () => ({ model, finished, failed }),
    )
    document.querySelector('form')!.requestSubmit()
    await settle()
    expect(failed).toHaveLength(1)
    expect(document.activeElement?.id).toBe('form_item_city')
    model.city = 'Huế'
    model.zip = '530000'
    document.querySelector('form')!.requestSubmit()
    await settle()
    expect(finished).toEqual([{ title: 'Kept', city: 'Huế', zip: '530000' }])
  })

  it('horizontal columns, colon and noStyle', async () => {
    const model = reactive({ a: '', b: '' })
    mountForm(
      `<IForm :model="model" :label-col="{ span: 6 }" :wrapper-col="{ span: 14 }">
        <IFormItem label="A" name="a"><IInput v-model="model.a" /></IFormItem>
        <IFormItem name="b" no-style><IInput v-model="model.b" /></IFormItem>
      </IForm>`,
      () => ({ model }),
    )
    await nextTick()
    const labelCol = document.querySelector<HTMLElement>('[data-part="label-col"]')!
    expect(labelCol.style.getPropertyValue('max-width')).toBe('25%')
    // (jsdom drops the priority of a property set after a shorthand; browsers keep it.)
    expect(labelCol.style.getPropertyPriority('flex')).toBe('important')
    expect(document.querySelector<HTMLElement>('[data-part="control"]')!.style.getPropertyValue('flex')).toMatch(/^0 0 58\.333/)
    expect(labelCol.textContent).toContain(':')
    // noStyle: only the control, still linked by id.
    expect(document.querySelectorAll('.i-form-item')).toHaveLength(1)
    expect(document.getElementById('form_item_b')).not.toBeNull()
  })

  it('labelSpacing sets the space under vertical labels', () => {
    mountForm(
      `<IForm :model="{}" layout="vertical" label-spacing="tight"><IFormItem label="A" /><IFormItem label="B" label-spacing="none" /></IForm>`,
      () => ({}),
    )
    const cols = [...document.querySelectorAll('[data-part="label-col"]')]
    expect(cols[0]!.className).toContain('pb-1')
    expect(cols[0]!.className).not.toContain('pb-2')
    expect(cols[1]!.className).toContain('pb-0')
  })

  it('disabled disables native controls', () => {
    mountForm(`<IForm :model="{}" disabled><input id="x" /></IForm>`, () => ({}))
    expect((document.getElementById('x') as HTMLInputElement).matches(':disabled')).toBe(true)
  })

  it('Form.useForm resets a state object', async () => {
    const state = reactive({ name: 'A', list: [1] })
    const { resetFields, validate } = Form.useForm(state, { name: [{ required: true, message: 'Name' }] })
    state.name = ''
    state.list.push(2)
    await expect(validate()).rejects.toMatchObject({ errorFields: [{ name: ['name'], errors: ['Name'] }] })
    resetFields()
    expect(state).toEqual({ name: 'A', list: [1] })
  })

  it('child spacing classes on the form reach the items through the fieldset', () => {
    mountForm(`<IForm :model="{}" class="mt-2 space-y-2 *:text-sm"><IFormItem label="A" /></IForm>`, () => ({}))
    expect(document.querySelector('fieldset')!.className.split(' ')).toEqual(['contents', 'space-y-2', '*:text-sm'])
  })

  it('a horizontal item row wraps', () => {
    mountForm(`<IForm :model="{}" layout="horizontal"><IFormItem label="Time"><input /></IFormItem></IForm>`, () => ({}))
    expect(document.querySelector('[data-part="row"]')!.className).toContain('flex-wrap')
    // The control's basis is its content (`flex: 1 1 auto`), so a control that does not fit wraps.
    expect(document.querySelector('[data-part="control"]')!.className).toContain('flex-[1_1_auto]')
  })

  it('a control column without a span flexes 1 1 auto, so its row wraps when the control does not fit', async () => {
    mountForm(`<IForm :model="{}" layout="horizontal" :label-col="{ span: 6 }" :wrapper-col="{ offset: 0 }"><IFormItem label="Posted at:"><input /></IFormItem></IForm>`, () => ({}))
    await nextTick()
    const control = document.querySelector<HTMLElement>('[data-part="control"]')!
    expect(control.style.getPropertyValue('flex')).toBe('1 1 auto')
  })

  it('form text takes the 0.x line height as a ratio at zero specificity', () => {
    mountForm(`<IForm :model="{}" class="text-xs" />`, () => ({}))
    const form = document.querySelector('form')!
    expect(form.className).toContain('[:where(&)]:text-sm/[1.5714285714285714]')
    expect(form.className).toContain('text-xs')
  })

  it('item gap stays below page classes and yields to a space-y parent', async () => {
    const model = reactive({ a: '', b: '' })
    const formRef = ref<FormApi>()
    mountForm(
      `<IForm ref="formRef" :model="model"><div class="space-y-0">
        <IFormItem id="a" label="A" name="a" class="mb-2" :rules="[{ required: true, message: 'A' }]"><IInput v-model="model.a" /></IFormItem>
        <IFormItem id="b" label="B" name="b"><IInput v-model="model.b" /></IFormItem>
      </div></IForm>`,
      () => ({ model, formRef }),
    )
    const a = document.getElementById('a')!
    // The default gap is only zero-specificity classes, so the page's mb-2 wins.
    expect(a.className.split(' ').filter((c) => /mb-/.test(c))).toEqual(
      expect.arrayContaining(['mb-2', '[:where(:not([class*=space-y-])>&:not(:last-child))]:mb-6', '[:where(:not(.i-box)>&:last-child)]:mb-6']),
    )
    expect(a.className).not.toMatch(/(^| )mb-6( |$)/)
    await formRef.value!.validate().catch(() => {})
    await settle()
    expect(a.className).toContain('[:where(&)]:mb-0')
    expect(a.className).not.toMatch(/(^| )mb-0( |$)/)
  })
})

describe('choice controls in a form item', () => {
  const components = { ICheckbox, ICheckboxGroup, IChipGroup, IForm, IFormItem, IInput, IRadioGroup, IRate, ISlider, ISwitch, IUpload }
  function mountControls(template: string, state: Record<string, unknown>, plugin: Record<string, unknown> = {}) {
    const w = mount({ components, setup: () => state, template }, { attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
    wrappers.push(w)
    return w
  }
  const submit = async () => {
    document.querySelector('form')!.requestSubmit()
    await settle()
  }
  const never = (message: string) => ({ validator: () => Promise.reject(message) })
  const text = (ids: string | null) => (ids ?? '').split(' ').map((id) => document.getElementById(id)?.textContent?.trim()).join(' ')

  it('each control takes the label of its item as its name and the message as its description', async () => {
    const model = reactive({ kind: 'a', days: [], chips: [], volume: 5, score: 1, on: false, agree: false, files: [] })
    const fail = [never('Not good')]
    mountControls(
      `<IForm :model="model" layout="vertical">
        <IFormItem label="Kind" name="kind" :rules="fail"><IRadioGroup v-model="model.kind" :options="['a', 'b']" /></IFormItem>
        <IFormItem label="Days" name="days" :rules="fail"><ICheckboxGroup v-model="model.days" :options="['a', 'b']" /></IFormItem>
        <IFormItem label="Volume" name="volume" :rules="fail"><ISlider v-model="model.volume" aria-describedby="hint" /></IFormItem>
        <IFormItem label="Score" name="score" :rules="fail"><IRate v-model="model.score" /></IFormItem>
        <IFormItem label="Notify" name="on" :rules="fail"><ISwitch v-model="model.on" text-on="On" text-off="Off" /></IFormItem>
        <IFormItem label="Agree" name="agree" :rules="fail"><ICheckbox v-model="model.agree" /></IFormItem>
        <IFormItem label="Files" name="files" :rules="fail"><IUpload dragger>Drop here</IUpload></IFormItem>
        <IFormItem label="Papers" name="files" :rules="fail"><IUpload><button type="button">Choose</button></IUpload></IFormItem>
        <IFormItem label="Named" name="kind" :rules="fail"><IRadioGroup aria-label="Own name" :options="['a']" /></IFormItem>
        <IFormItem label="Chips" name="chips" :rules="fail"><IChipGroup label="Topics" multiple :options="[{ value: 'a', label: 'A' }]" /></IFormItem>
      </IForm><p id="hint">Loudness</p>`,
      { model, fail },
    )
    const controls = ['[role="radiogroup"]', '.i-checkbox-group', '.i-slider [role="slider"]', '.i-rate', '[role="switch"]', '.i-checkbox:not(.i-checkbox-group *) input', '[data-part="zone"]', '.i-upload[role="group"]'].map((s) => document.querySelector(s)!)
    expect(controls.map((el) => text(el.getAttribute('aria-labelledby')))).toEqual(['Kind', 'Days', 'Volume', 'Score', 'Notify Off', 'Agree', 'Files Drop here', 'Papers'])
    expect(controls.map((el) => el.getAttribute('aria-describedby'))).toEqual([null, null, 'hint', null, null, null, null, null])
    await submit()
    expect(controls.map((el) => text(el.getAttribute('aria-describedby')))).toEqual(['Not good', 'Not good', 'Loudness Not good', 'Not good', 'Not good', 'Not good', 'Not good', 'Not good'])
    for (const i of [0, 2, 3, 4, 5]) expect(controls[i]!.getAttribute('aria-invalid')).toBe('true')
    // A name of the page wins; a chip group is named by its legend.
    const named = document.querySelector('[aria-label="Own name"]')!
    expect(named.getAttribute('aria-labelledby')).toBeNull()
    expect(text(document.querySelector('.i-chip-group')!.getAttribute('aria-describedby'))).toBe('Not good')
  })

  it('a text field, a select and a date picker point at the message too', async () => {
    const model = reactive({ title: '', city: null, day: null })
    const { IDatePicker, ISelect } = await import('../src/index.ts')
    const w = mount({ components: { ...components, IDatePicker, ISelect }, setup: () => ({ model, fail: [never('Not good')] }), template: `<IForm :model="model">
      <IFormItem label="Title" name="title" :rules="fail"><IInput v-model="model.title" aria-describedby="hint" /></IFormItem>
      <IFormItem label="City" name="city" :rules="fail"><ISelect v-model="model.city" :options="[]" /></IFormItem>
      <IFormItem label="Day" name="day" :rules="fail"><IDatePicker v-model:value="model.day" /></IFormItem>
    </IForm><p id="hint">Short</p>` }, { attachTo: document.body, global: { plugins: [IspaElement] } })
    wrappers.push(w)
    await submit()
    const described = (id: string) => text(document.getElementById(id)!.getAttribute('aria-describedby'))
    expect(described('form_item_title')).toBe('Short Not good')
    expect(described('form_item_city')).toContain('Not good')
    expect(described('form_item_day')).toBe('Not good')
  })

  it.each([
    ['cascader', '<ICascader aria-describedby="hint" :options="[]" />', '[role="combobox"]'],
    ['color input', '<IColorInput aria-describedby="hint" />', '[data-part="field"] input'],
    ['one-time code', '<IOtpInput aria-describedby="hint" />', '.i-otp-input input'],
    ['segmented', '<ISegmented aria-describedby="hint" :options="[]" />', '[role="radiogroup"]'],
    ['range picker', '<IRangePicker aria-describedby="hint" />', '[data-part="start"]'],
    ['time range picker', '<ITimeRangePicker aria-describedby="hint" />', '[data-part="start"]'],
  ])('%s keeps the description of the page and adds the message of its item', async (_, control, selector) => {
    const { ICascader, IColorInput, IOtpInput, IRangePicker, ISegmented, ITimeRangePicker } = await import('../src/index.ts')
    const w = mount({ components: { ...components, ICascader, IColorInput, IOtpInput, IRangePicker, ISegmented, ITimeRangePicker }, setup: () => ({ model: reactive({ a: null }), fail: [never('Not good')] }), template: `<IForm :model="model">
      <IFormItem name="a" :rules="fail">${control}</IFormItem>
    </IForm><p id="hint">Short</p>` }, { attachTo: document.body, global: { plugins: [IspaElement] } })
    wrappers.push(w)
    const described = (el: Element) => text(el.getAttribute('aria-describedby')).trim()
    expect(described(document.querySelector(selector)!)).toBe('Short')
    await submit()
    expect(described(document.querySelector(selector)!)).toMatch(/^Short\b.*Not good$/)
    // The description is on the control alone, and both ends of a range have the message.
    expect(document.querySelectorAll('[aria-describedby~="hint"]')).toHaveLength(1)
    const end = document.querySelector('[data-part="end"]')
    if (end) expect(described(end)).toBe('Not good')
  })

  it('a change of a switch, slider, rate, chip group or upload runs the change rules, so a fixed field loses its message', async () => {
    const model = reactive({ on: false, volume: 0, score: 0, chip: null as string | null, files: [] as unknown[] })
    const rule = (ok: (v: never) => boolean) => ({ validator: (_: unknown, v: never) => ok(v) || new Error('Fix it') })
    const rules = { on: rule((v) => v === true), volume: rule((v) => v > 0), score: rule((v) => v > 0), chip: rule((v) => v === 'a'), files: rule((v: never) => (v as unknown[]).length > 0) }
    const w = mountControls(
      `<IForm :model="model" :rules="rules">
        <IFormItem name="on"><ISwitch v-model="model.on" /></IFormItem>
        <IFormItem name="volume"><ISlider v-model="model.volume" /></IFormItem>
        <IFormItem name="score"><IRate v-model="model.score" /></IFormItem>
        <IFormItem name="chip"><IChipGroup v-model="model.chip" label="C" :options="[{ value: 'a', label: 'A' }]" /></IFormItem>
        <IFormItem name="files"><IUpload v-model:file-list="model.files"><button type="button">Choose</button></IUpload></IFormItem>
      </IForm>`,
      { model, rules },
    )
    const states = () => [...document.querySelectorAll('.i-form-item')].map((el) => el.getAttribute('data-status'))
    await submit()
    expect(states()).toEqual(Array(5).fill('error'))
    await w.get('[role="switch"]').trigger('click')
    await w.get('.i-slider [role="slider"]').trigger('keydown', { key: 'ArrowRight' })
    await w.get('[data-star="2"]').trigger('click')
    await w.get('.i-chip-group input').setValue(true)
    const file = w.get('input[type="file"]')
    Object.defineProperty(file.element, 'files', { value: [new File(['x'], 'a.txt')], configurable: true })
    await file.trigger('change')
    await settle()
    expect(states()).toEqual(Array(5).fill('success'))
  })

  it('a control reports a blur when the focus leaves it, not when it moves inside', async () => {
    const model = reactive({ kind: '', on: false })
    const rules = { kind: { required: true, trigger: 'blur', message: 'Choose' }, on: { ...never('Turn on'), trigger: 'blur' } }
    mountControls(
      `<IForm :model="model" :rules="rules">
        <IFormItem name="kind"><IRadioGroup v-model="model.kind" :options="['a', 'b']" /></IFormItem>
        <IFormItem name="on"><ISwitch v-model="model.on" /></IFormItem>
      </IForm>`,
      { model, rules },
    )
    const radios = document.querySelectorAll<HTMLInputElement>('input[type="radio"]')
    const messages = () => [...document.querySelectorAll('[data-part="help"] > div')].map((el) => el.textContent)
    radios[0]!.focus()
    radios[1]!.focus()
    await settle()
    expect(messages()).toEqual([])
    document.querySelector<HTMLElement>('[role="switch"]')!.focus()
    await settle()
    expect(messages()).toEqual(['Choose'])
    document.querySelector<HTMLElement>('[role="switch"]')!.blur()
    await settle()
    expect(messages()).toEqual(['Choose', 'Turn on'])
  })

  it('a failed submit and a click on the label focus a switch or the button of an upload', async () => {
    const model = reactive({ on: false, files: [] })
    const fail = [never('No')]
    const w = mountControls(
      `<IForm :model="model">
        <IFormItem name="on" :rules="fail"><template #label>Notify <button type="button" id="help">?</button></template><ISwitch v-model="model.on" /></IFormItem>
        <IFormItem label="Files" name="files"><IUpload><button type="button" id="choose">Choose</button></IUpload></IFormItem>
        <button type="submit">Save</button>
      </IForm>`,
      { model, fail },
    )
    await submit()
    expect(document.activeElement?.getAttribute('role')).toBe('switch')
    await w.findAll('[data-part="label"]')[1]!.trigger('click')
    expect(document.activeElement?.id).toBe('choose')
  })

  it('a disabled form disables a slider, a rate and a drop zone', () => {
    mountControls('<IForm disabled><ISlider /><IRate /><IUpload dragger>Drop</IUpload></IForm>', {})
    expect(document.querySelector('.i-slider [role="slider"]')!.getAttribute('aria-disabled')).toBe('true')
    expect(document.querySelector('.i-rate')!.getAttribute('role')).toBe('img')
    expect(document.querySelector('[data-part="zone"]')!.getAttribute('aria-disabled')).toBe('true')
  })

  it('built-in messages name the field by its label, in the language of the page', async () => {
    const model = reactive({ phone: 'ab' })
    const t = (key: string, fallback: string) => (key === 'ispa.form.string-min' ? '${label} cần ít nhất ${min} ký tự' : fallback)
    const template = `<IForm :model="model"><IFormItem label="Phone" name="phone" :rules="[{ min: 3 }, { type: 'email' }]"><IInput v-model="model.phone" /></IFormItem></IForm>`
    mountControls(template, { model }, { t })
    await submit()
    expect([...document.querySelectorAll('[data-part="help"] > div')].map((el) => el.textContent)).toEqual(['Phone cần ít nhất 3 ký tự', 'Phone is not a valid email'])
  })

  it('every built-in message is a string of the contract', async () => {
    const { RULE_MESSAGES } = await import('@ispa-tech/element-core')
    const { loadContract } = await import('@ispa-tech/element-contracts')
    const strings = loadContract('form').strings
    for (const [key, message] of Object.entries(RULE_MESSAGES)) expect(strings[`ispa.form.${key}`], key).toBe(message)
  })
})

describe('form item: validation timing, required and the live region', () => {
  const settle = async () => {
    for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r))
  }

  it('waits for the blur, then checks on change, and speaks through one polite region', async () => {
    const model = reactive({ email: '' })
    const w = mount(
      defineComponent({
        components: { IForm, IFormItem, IInput },
        setup: () => ({ model }),
        template: `<IForm :model="model"><IFormItem label="Email" name="email" extra="Work address" required :rules="[{ type: 'email', message: 'Not an email' }]"><IInput v-model="model.email" /></IFormItem></IForm>`,
      }),
      { attachTo: document.body },
    )
    const input = w.get('input')
    const live = w.get('[data-part="live"]')
    await input.setValue('a')
    await settle()
    expect(w.find('[data-part="help"]').exists()).toBe(false)
    await input.trigger('blur')
    await settle()
    expect(live.attributes('aria-live')).toBe('polite')
    expect(live.text()).toBe('Not an email')
    expect(w.find('[role="alert"]').exists()).toBe(false)
    await input.setValue('a@b.co')
    await settle()
    expect(w.find('[data-part="help"]').exists()).toBe(false)
    expect(live.text()).toBe('')
    w.unmount()
  })

  it('tells a control it is required and adds the extra line to its description', async () => {
    const model = reactive({ agree: false })
    const w = mount(
      defineComponent({
        components: { IForm, IFormItem, ISwitch },
        setup: () => ({ model }),
        template: `<IForm :model="model"><IFormItem label="Agree" name="agree" required extra="Read the terms"><ISwitch v-model="model.agree" /></IFormItem></IForm>`,
      }),
      { attachTo: document.body },
    )
    const control = w.get('[role="switch"]')
    expect(control.attributes('aria-required')).toBe('true')
    expect(control.attributes('aria-describedby')).toBe(w.get('[data-part="extra"]').attributes('id'))
    w.unmount()
  })

  // Contract form-item.md: ARIA allows `aria-required` on `radiogroup`, not on `group`.
  it('marks a required radio group, and neither a checkbox group, a chip group nor their boxes', () => {
    const options = [{ value: 'a', label: 'A' }]
    const w = mount(
      defineComponent({
        components: { IForm, IFormItem, IRadioGroup, ICheckboxGroup, IChipGroup },
        setup: () => ({ model: reactive({ one: null, many: [], chip: null, chips: [] }), options }),
        template: `<IForm :model="model">
          <IFormItem label="One" name="one" required><IRadioGroup v-model="model.one" :options="options" /></IFormItem>
          <IFormItem label="Many" name="many" required><ICheckboxGroup v-model="model.many" :options="options" /></IFormItem>
          <IFormItem label="Chip" name="chip" required><IChipGroup v-model="model.chip" label="Chip" :options="options" /></IFormItem>
          <IFormItem label="Chips" name="chips" required><IChipGroup v-model="model.chips" label="Chips" multiple :options="options" /></IFormItem>
        </IForm>`,
      }),
      { attachTo: document.body },
    )
    wrappers.push(w)
    expect(w.findAll('[aria-required]').map((el) => el.attributes('role'))).toEqual(['radiogroup'])
    expect(w.findAll('[data-part="required"]')).toHaveLength(4)
  })

  // Contract form-item.md: a required item sets `aria-required` on the control. The control is the element that takes the focus.
  describe('aria-required on the element that takes the focus', () => {
    const controls: Array<[string, string, string]> = [
      ['IInput', '<IInput v-model="model.value" />', 'input'],
      ['ITextarea', '<ITextarea v-model="model.value" />', 'textarea'],
      ['IInputNumber', '<IInputNumber v-model="model.number" />', '[role="spinbutton"]'],
      ['ISelect', '<ISelect v-model="model.value" :options="options" />', '[role="combobox"]'],
      ['IAutoComplete', '<IAutoComplete v-model="model.value" :options="options" />', '[role="combobox"]'],
      ['ICascader', '<ICascader v-model="model.path" :options="options" />', '[role="combobox"]'],
      ['IOtpInput', '<IOtpInput v-model="model.value" />', 'input'],
      ['IColorInput', '<IColorInput v-model="model.value" />', 'input[type="text"], input:not([type])'],
    ]
    const components = { IForm, IFormItem, IInput, ITextarea, IInputNumber, ISelect, IAutoComplete, ICascader, IOtpInput, IColorInput }
    const mountField = (control: string, item: string) => {
      const state = { model: reactive({ value: '', number: null, path: [] }), options: [{ value: 'a', label: 'A' }], needed: ref(true), rules: ref<unknown[]>([]) }
      const w = mount(defineComponent({ components, setup: () => state, template: `<IForm :model="model"><IFormItem label="Field" name="value" ${item}>${control}</IFormItem></IForm>` }), { attachTo: document.body })
      wrappers.push(w)
      return { w, ...state }
    }

    it.each(controls)('%s: follows the required prop of the item, on and off', async (_name, control, selector) => {
      const { w, needed } = mountField(control, ':required="needed"')
      for (const el of w.findAll(selector)) expect(el.attributes('aria-required')).toBe('true')
      expect(w.findAll(selector).length).toBeGreaterThan(0)
      needed.value = false
      await nextTick()
      for (const el of w.findAll(selector)) expect(el.attributes('aria-required')).toBeUndefined()
    })

    it.each(controls)('%s: follows a required rule that comes and goes, and an optional item has none', async (_name, control, selector) => {
      const { w, rules } = mountField(control, ':rules="rules"')
      for (const el of w.findAll(selector)) expect(el.attributes('aria-required')).toBeUndefined()
      rules.value = [{ required: true }]
      await nextTick()
      for (const el of w.findAll(selector)) expect(el.attributes('aria-required')).toBe('true')
      rules.value = [{ max: 10 }]
      await nextTick()
      for (const el of w.findAll(selector)) expect(el.attributes('aria-required')).toBeUndefined()
    })

    it.each(controls)('%s: outside a form item it has none', (_name, control, selector) => {
      const state = { model: reactive({ value: '', number: null, path: [] }), options: [{ value: 'a', label: 'A' }] }
      const w = mount(defineComponent({ components, setup: () => state, template: `<div>${control}</div>` }), { attachTo: document.body })
      wrappers.push(w)
      for (const el of w.findAll(selector)) expect(el.attributes('aria-required')).toBeUndefined()
    })

    it('the value the page passes wins over the item', () => {
      const { w } = mountField('<IInput v-model="model.value" aria-required="false" />', 'required')
      expect(w.get('input').attributes('aria-required')).toBe('false')
      const other = mountField('<IInput v-model="model.value" aria-required="true" />', '')
      expect(other.w.get('input').attributes('aria-required')).toBe('true')
    })
  })

  it('stacks a horizontal item below 640px', () => {
    const matchMedia = window.matchMedia
    window.matchMedia = ((query: string) => ({ matches: query.includes('max-width: 639'), addEventListener() {}, removeEventListener() {} })) as never
    const w = mount(
      defineComponent({ components: { IForm, IFormItem }, template: `<IForm><IFormItem label="Name" :label-col="{ span: 6 }"><span /></IFormItem></IForm>` }),
    )
    expect(w.get('[data-part="row"]').classes()).toContain('flex-col')
    window.matchMedia = matchMedia
    w.unmount()
  })
})
