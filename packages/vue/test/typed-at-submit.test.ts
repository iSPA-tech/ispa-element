import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reactive, ref, watch } from 'vue'
import { IColorInput, IForm, IFormItem, IInputNumber, ISelect, IspaElement } from '../src/index.ts'

// Text that a colour or a number field shows and that is not its value, at the moment a form is submitted without the field being left.
const wrappers: Array<{ unmount(): void }> = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

const HINT = 'Enter a color like #1a2b3c'
const CONTROLS = '<IColorInput v-model="model.color" name="color" /><IInputNumber v-model="model.copies" name="copies" :max="10" />'
function setup(template: string, more: Record<string, unknown> = {}) {
  const model = reactive<Record<string, unknown>>({ color: '#112233', copies: 5 })
  const [finish, failed] = [vi.fn(), vi.fn()]
  const sent: unknown[] = []
  const send = (event: Event) => {
    event.preventDefault()
    sent.push({ model: { ...model }, posted: Object.fromEntries(new FormData(event.target as HTMLFormElement)) })
  }
  const w = mount({ components: { IColorInput, IForm, IFormItem, IInputNumber, ISelect }, setup: () => ({ model, finish, failed, send, ...more }), template }, { attachTo: document.body, global: { plugins: [IspaElement] } })
  wrappers.push(w)
  const box = (name: string) => w.get<HTMLInputElement>(`input[name="${name}"]`)
  return {
    w, model, finish, failed, sent, box,
    async type(name: string, text: string) {
      box(name).element.focus()
      await box(name).setValue(text)
    },
    async submit() {
      w.get<HTMLFormElement>('form').element.requestSubmit()
      await flushPromises()
    },
  }
}
const native = () => setup(`<form @submit="send">${CONTROLS}</form>`)
const inForm = () => setup(`<IForm :model="model" @finish="finish" @finish-failed="failed"><IFormItem name="color" label="Color"><IColorInput v-model="model.color" name="color" /></IFormItem><IFormItem name="copies" label="Copies"><IInputNumber v-model="model.copies" name="copies" :max="10" /></IFormItem></IForm>`)

describe('a colour that is typed when the form is submitted', () => {
  it('is read first: the model and the posted text are the new colour', async () => {
    const f = native()
    await f.type('color', '#ABC')
    await f.submit()
    expect(f.sent).toEqual([{ model: { color: '#aabbcc', copies: 5 }, posted: { color: '#aabbcc', copies: '5' } }])
    const g = inForm()
    await g.type('color', '#ABC')
    await g.submit()
    expect(g.finish).toHaveBeenCalledWith({ color: '#aabbcc', copies: 5 })
  })

  it('is refused when it is not a colour: the old one is not sent in its place, until the text is corrected', async () => {
    const f = native()
    await f.type('color', 'zzz')
    await f.submit()
    await f.submit()
    expect(f.sent).toEqual([])
    expect(f.w.get('[data-part="error"]').text()).toBe(HINT)
    expect(document.activeElement).toBe(f.box('color').element)
    await f.type('color', '#fff')
    await f.submit()
    expect(f.sent).toHaveLength(1)

    const g = inForm()
    await g.type('color', 'zzz')
    await g.submit()
    expect(g.finish).not.toHaveBeenCalled()
    expect(g.failed.mock.calls[0]![0]).toMatchObject({ errorFields: [{ name: ['color'], errors: [HINT] }] })
    // The field says it, and the item does not say it again.
    expect(g.w.text().split(HINT)).toHaveLength(2)
    await g.type('color', '')
    await g.submit()
    expect(g.finish).toHaveBeenCalledWith({ color: '', copies: 5 })
  })

  it('a preset or a value that the page writes takes the place of the text', async () => {
    const f = inForm()
    await f.type('color', 'zzz')
    await f.box('color').trigger('blur')
    f.model.color = '#445566'
    await flushPromises()
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith({ color: '#445566', copies: 5 })
  })

  it('a form reset shows the value again', async () => {
    const f = native()
    await f.type('color', 'zzz')
    await f.box('color').trigger('blur')
    f.w.get<HTMLFormElement>('form').element.reset()
    await new Promise((resolve) => setTimeout(resolve))
    await flushPromises()
    expect(f.box('color').element.value).toBe('#112233')
    expect(f.w.get('[data-part="error"]').text()).toBe('')
    await f.submit()
    expect(f.sent).toHaveLength(1)
  })
})

describe('a wrong colour that nobody can reach', () => {
  it('in a fieldset that the page disables takes no part', async () => {
    const f = setup('<form @submit="send"><fieldset :disabled="model.off"><IColorInput v-model="model.color" name="color" /></fieldset></form>')
    await f.type('color', 'zzz')
    await f.box('color').trigger('blur')
    await f.submit()
    expect(f.sent).toHaveLength(0)
    f.model.off = true
    await flushPromises()
    await f.submit()
    expect(f.sent).toHaveLength(1)
  })

  it('in a hidden part keeps refusing, as an invalid control of the browser does', async () => {
    const f = setup('<form @submit="send"><div v-show="!model.hidden"><IColorInput v-model="model.color" name="color" /></div></form>')
    await f.type('color', 'zzz')
    await f.box('color').trigger('blur')
    f.model.hidden = true
    await flushPromises()
    await f.submit()
    expect(f.sent).toHaveLength(0)
    expect(f.box('color').element.validity.customError).toBe(true)
  })
})

describe('a form reset of a field that the page does not bind', () => {
  it.each([
    ['color', '<IColorInput name="color" />', '#abc', ''],
    ['color', '<IColorInput model-value="#112233" name="color" />', '#abc', '#112233'],
    ['copies', '<IInputNumber name="copies" />', '7', ''],
    ['copies', '<IInputNumber :model-value="5" name="copies" />', '7', '5'],
  ])('%s: %s goes back to what the page gave it', async (name, field, text, first) => {
    const f = setup(`<form @submit="send">${field}</form>`)
    await f.type(name, text)
    await f.box(name).trigger('blur')
    f.w.get<HTMLFormElement>('form').element.reset()
    await new Promise((resolve) => setTimeout(resolve))
    await flushPromises()
    expect(f.box(name).element.value).toBe(first)
    await f.submit()
    expect(f.sent).toMatchObject([{ posted: { [name]: first } }])
  })
})

describe('a number that is typed when the form is submitted', () => {
  // As it is on Enter and on leaving the field: over the limit is the limit, an unreadable text goes back.
  const CASES: Array<[text: string, number: number | null, shown: string]> = [['99', 10, '10'], ['abc', 5, '5'], ['7.', 7, '7'], ['', null, ''], ['0', 0, '0']]
  it.each(CASES)('"%s" is settled first: what is shown is what is sent', async (text, copies, shown) => {
    const f = native()
    await f.type('copies', text)
    await f.submit()
    expect(f.sent).toEqual([{ model: { color: '#112233', copies }, posted: { color: '#112233', copies: shown } }])
    expect(f.box('copies').element.value).toBe(shown)
    const g = inForm()
    await g.type('copies', text)
    await g.submit()
    expect(g.finish).toHaveBeenCalledTimes(1)
    expect(g.finish).toHaveBeenCalledWith({ color: '#112233', copies })
    expect(g.box('copies').element.value).toBe(shown)
  })
})

describe('a validate() that is no submit, while somebody types', () => {
  // The next key comes to the text as the person left it, in an item of the form and beside one.
  const place = (named: boolean, field: string) => `<IForm ref="form" :model="model">${named ? `<IFormItem name="x">${field}</IFormItem>` : field}</IForm>`
  async function typing(field: string, named: boolean, keys: string[], each: boolean) {
    const form = ref<{ validate: () => Promise<unknown> }>()
    const model = reactive<Record<string, unknown>>({ color: '', copies: null })
    const w = mount({ components: { IColorInput, IForm, IFormItem, IInputNumber }, setup: () => ({ form, model }), template: place(named, field) }, { attachTo: document.body, global: { plugins: [IspaElement] } })
    wrappers.push(w)
    if (each) watch(model, () => void form.value!.validate().catch(() => {}))
    const box = w.get<HTMLInputElement>('input[name="x"]')
    box.element.focus()
    for (const key of keys) {
      await box.setValue(box.element.value + key)
      if (!each) await form.value!.validate().catch(() => {})
      await flushPromises()
    }
    return { box, model, leave: async () => (box.element.blur(), await flushPromises()) }
  }

  it.each([true, false])('leaves a number as it is typed (in a named item: %s)', async (named) => {
    const places = await typing('<IInputNumber v-model="model.copies" name="x" :precision="2" />', named, ['7', '5'], true)
    expect([places.box.element.value, places.model.copies]).toEqual(['75', 75])
    const limited = await typing('<IInputNumber v-model="model.copies" name="x" :min="10" />', named, ['1', '5'], false)
    expect([limited.box.element.value, limited.model.copies]).toEqual(['15', 15])
  })

  it.each([true, false])('leaves a colour as it is typed (in a named item: %s)', async (named) => {
    const f = await typing('<IColorInput v-model="model.color" name="x" />', named, ['#abc', 'def'], false)
    expect([f.box.element.value, f.model.color]).toEqual(['#abcdef', ''])
    await f.leave()
    expect(f.model.color).toBe('#abcdef')
  })

  // Whoever saves after `await validate()` would save the value before.
  const UNFINISHED = 'Finish typing in this field first'
  it.each([
    ['<IInputNumber v-model="model.x" name="x" :max="10" />', 5, '99', 10],
    ['<IInputNumber v-model="model.x" name="x" :max="10" />', 5, 'abc', 5],
    ['<IColorInput v-model="model.x" name="x" />', '#112233', '#abcdef', '#abcdef'],
  ])('refuses to give the value before for text that is another one: %s, %s, then %s', async (field, before, text, after) => {
    for (const named of [true, false]) {
      const form = ref<{ validate: (names?: string[]) => Promise<unknown> }>()
      const f = setup(place(named, field), { form })
      f.model.x = before
      await flushPromises()
      await f.type('x', text)
      await expect(form.value!.validate()).rejects.toMatchObject({ outOfDate: false, errorFields: [{ name: named ? ['x'] : [], errors: [UNFINISHED] }] })
      expect([f.box('x').element.value, f.model.x]).toEqual([text, before])
      if (named) await expect(form.value!.validate(['x'])).rejects.toMatchObject({ errorFields: [{ name: ['x'] }] })
      f.box('x').element.blur()
      await flushPromises()
      await expect(form.value!.validate()).resolves.toBeDefined()
      expect(f.model.x).toBe(after)
    }
  })

  it.each([[':precision="2"', 19.999], [':min="1"', 0]])('gives the value of the page back that nobody has touched: %s, %s', async (limit, copies) => {
    const form = ref<{ validate: () => Promise<unknown> }>()
    const f = setup(place(true, `<IInputNumber v-model="model.x" name="x" ${limit} />`), { form })
    f.model.x = copies
    await flushPromises()
    f.box('x').element.focus()
    await flushPromises()
    await expect(form.value!.validate()).resolves.toMatchObject({ x: copies })
  })

  it.each([['7', 7], ['7.', 7], ['7.00', 7], ['', null]])('gives the number that the text "%s" is already', async (text, copies) => {
    const form = ref<{ validate: () => Promise<unknown> }>()
    const f = setup(place(true, '<IInputNumber v-model="model.x" name="x" :max="10" />'), { form })
    f.model.x = 5
    await flushPromises()
    await f.type('x', text)
    await expect(form.value!.validate()).resolves.toMatchObject({ x: copies })
    expect(f.box('x').element.value).toBe(text)
  })

  it('names a field once that a rule refuses too, and asks no field that the page disabled', async () => {
    const form = ref<{ validate: () => Promise<unknown> }>()
    const f = setup('<IForm ref="form" :model="model"><IFormItem name="x" :rules="[{ required: true, message: \'Needed\' }]"><IInputNumber v-model="model.x" name="x" :max="10" :disabled="model.off" /></IFormItem></IForm>', { form })
    f.model.x = null
    f.model.off = false
    await flushPromises()
    await f.type('x', '99')
    await expect(form.value!.validate()).rejects.toMatchObject({ errorFields: [{ name: ['x'], errors: ['Needed'] }] })
    f.model.x = 4
    f.model.off = true
    await flushPromises()
    await expect(form.value!.validate()).resolves.toMatchObject({ x: 4 })
  })

  it('leaves a tag as it is typed, and a submit takes it', async () => {
    const form = ref<{ validate: () => Promise<unknown> }>()
    const f = setup('<IForm ref="form" :model="model" @finish="finish"><IFormItem name="tags"><ISelect v-model="model.tags" mode="tags" /></IFormItem></IForm>', { form })
    f.model.tags = []
    const box = f.w.get<HTMLInputElement>('input')
    box.element.focus()
    await box.setValue('ne')
    await expect(form.value!.validate()).rejects.toMatchObject({ outOfDate: false, errorFields: [{ name: ['tags'], errors: [UNFINISHED] }] })
    expect([box.element.value, f.model.tags]).toEqual(['ne', []])
    await box.setValue('new')
    await f.submit()
    expect(f.finish).toHaveBeenCalledWith(expect.objectContaining({ tags: ['new'] }))
  })
})
