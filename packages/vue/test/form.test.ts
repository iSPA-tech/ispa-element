import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
import { IForm, IFormItem, IInput, Form } from '../src/index.ts'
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
    // The item gives its control ant-design's id from the path, and the label points at it.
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
    const help = [...document.querySelectorAll('[data-part="help"] [role="alert"]')].map((el) => el.textContent)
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
    await settle()
    expect(document.querySelector('[role="alert"]')?.textContent).toBe('Please enter Title')
    model.tags.push('b')
    model.address.city = 'Huế'
    formRef.value!.resetFields()
    await settle()
    expect(model).toEqual({ title: 'Start', tags: ['a'], address: { city: 'Hà Nội' } })
    // The reset does not validate the values it writes, and the message is gone.
    expect(document.querySelector('[role="alert"]')).toBeNull()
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
    const messages = () => [...document.querySelectorAll('[role="alert"]')].map((el) => el.textContent)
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

  it('a horizontal item row wraps, as ant-design rows do', () => {
    mountForm(`<IForm :model="{}" layout="horizontal"><IFormItem label="Time"><input /></IFormItem></IForm>`, () => ({}))
    expect(document.querySelector('[data-part="row"]')!.className).toContain('flex-wrap')
    // The control's basis is its content (ant-design's flex: 1 1 auto), so a control that does not fit wraps.
    expect(document.querySelector('[data-part="control"]')!.className).toContain('flex-[1_1_auto]')
  })

  it('a control column without a span flexes 1 1 auto, so its row wraps when the control does not fit', async () => {
    mountForm(`<IForm :model="{}" layout="horizontal" :label-col="{ span: 6 }" :wrapper-col="{ offset: 0 }"><IFormItem label="Posted at:"><input /></IFormItem></IForm>`, () => ({}))
    await nextTick()
    const control = document.querySelector<HTMLElement>('[data-part="control"]')!
    expect(control.style.getPropertyValue('flex')).toBe('1 1 auto')
  })

  it('form text takes ant-design line height as a ratio at zero specificity', () => {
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
