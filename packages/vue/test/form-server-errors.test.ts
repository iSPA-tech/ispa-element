import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, nextTick, reactive, ref } from 'vue'
import { IForm, IFormItem, IInput, IspaElement } from '../src/index.ts'

type Errors = Record<string, string | string[]>
type Result = { unknown: Record<string, string[]>; stale: Record<string, string[]> }
type FormApi = {
  setFieldErrors(errors: Errors, values?: Record<string, unknown>): Result
  getFieldErrors(names?: unknown[]): Array<{ name: Array<string | number>; errors: string[]; source: string }>
  validate(names?: unknown[]): Promise<Record<string, unknown>>
  resetFields(names?: unknown[]): void
  clearValidate(names?: unknown[]): void
}

const wrappers: Array<{ unmount(): void }> = []
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})
function mountForm(template: string, setup: () => Record<string, unknown>) {
  const w = mount({ components: { IForm, IFormItem, IInput }, setup, template }, { attachTo: document.body, global: { plugins: [IspaElement] } })
  wrappers.push(w)
  return w
}
type Wrapper = ReturnType<typeof mountForm>
const settle = async () => {
  await flushPromises()
  await new Promise((r) => setTimeout(r, 0))
  await flushPromises()
}
const submit = async (w: Wrapper) => {
  await w.get('form').trigger('submit')
  await settle()
}
const api = (w: Wrapper) => w.findComponent({ name: 'IForm' }).vm as unknown as FormApi
const item = (w: Wrapper, id: string) => w.get(`#${id}`).element.closest('.i-form-item')!
const help = (w: Wrapper, id: string) => [...item(w, id).querySelectorAll('[data-part="help"] > div')].map((el) => el.textContent)
const live = (w: Wrapper, id: string) => item(w, id).querySelector('[data-part="live"]')!.textContent

/** A form with a title (required), a nested city, and a note without rules. `sent` holds the values of each `finish`. */
function page(extra = '') {
  const model = reactive({ title: 'Dune', address: { city: 'Hue' }, note: 'n' })
  const sent: Array<Record<string, unknown>> = []
  const failed: Array<{ errorFields: Array<{ name: unknown }> }> = []
  const w = mountForm(
    `<IForm :model="model" :rules="rules" layout="vertical" name="f" ${extra} @finish="(v) => sent.push(v)" @finish-failed="(i) => failed.push(i)">
      <IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem>
      <IFormItem label="City" :name="['address', 'city']"><IInput v-model="model.address.city" /></IFormItem>
      <IFormItem label="Note" name="note" extra="Free text"><IInput v-model="model.note" /></IFormItem>
      <button type="submit">Save</button>
    </IForm>`,
    () => ({ model, rules: { title: [{ required: true }], 'address.city': [{ required: true }] }, sent, failed }),
  )
  return { w, model, sent, failed, form: api(w) }
}

describe('IForm setFieldErrors', () => {
  it('shows one or several messages at plain and nested fields, and keeps the values', async () => {
    const { w, model, form } = page()
    expect(form.setFieldErrors({ title: ['Already taken', 'Too common'], 'address.city': 'Unknown city' })).toEqual({ unknown: {}, stale: {} })
    await settle()
    expect(help(w, 'f_title')).toEqual(['Already taken', 'Too common'])
    expect(help(w, 'f_address_city')).toEqual(['Unknown city'])
    expect(model).toEqual({ title: 'Dune', address: { city: 'Hue' }, note: 'n' })
  })

  it('is as accessible as an error of a rule', async () => {
    const { w, form } = page()
    form.setFieldErrors({ note: 'Too rude' })
    await settle()
    const input = w.get('#f_note')
    expect(input.attributes('aria-invalid')).toBe('true')
    const texts = input.attributes('aria-describedby')!.split(' ').map((id) => document.getElementById(id)?.textContent)
    expect(texts).toEqual(['Too rude', 'Free text'])
    expect(live(w, 'f_note')).toBe('Too rude')
    expect(item(w, 'f_note').getAttribute('data-status')).toBe('error')
    await input.setValue('kind')
    await settle()
    expect(input.attributes('aria-invalid')).toBeUndefined()
    expect(live(w, 'f_note')).toBe('')
  })

  it('goes at the first edit of its field, and only there', async () => {
    const { w, model, form } = page()
    form.setFieldErrors({ title: 'Already taken', note: 'Too rude' })
    await settle()
    await w.get('#f_title').setValue('Dune 2')
    expect(help(w, 'f_title')).toEqual([])
    expect(help(w, 'f_note')).toEqual(['Too rude'])
    // The page writes the value, and the old value does not bring the error back.
    model.note = 'x'
    await nextTick()
    model.note = 'n'
    await settle()
    expect(help(w, 'f_note')).toEqual([])
  })

  it('stands while a rule runs that passes, gives way to the error of a rule, and is back when that is gone', async () => {
    let refuse = false
    const model = reactive({ end: '5' })
    const w = mountForm(
      `<IForm :model="model" name="f"><IFormItem label="End" name="end" :rules="rules"><IInput v-model="model.end" /></IFormItem></IForm>`,
      () => ({ model, rules: [{ validator: () => (refuse ? Promise.reject('Before the start') : Promise.resolve()) }] }),
    )
    api(w).setFieldErrors({ end: 'Closed that day' })
    await w.get('#f_end').trigger('blur')
    await settle()
    expect(help(w, 'f_end')).toEqual(['Closed that day'])
    refuse = true
    await api(w).validate().catch(() => {})
    await settle()
    expect(help(w, 'f_end')).toEqual(['Before the start'])
    expect(api(w).getFieldErrors()).toEqual([{ name: ['end'], errors: ['Before the start'], source: 'rule' }])
    refuse = false
    await expect(api(w).validate()).resolves.toEqual({ end: '5' })
    await settle()
    expect(help(w, 'f_end')).toEqual(['Closed that day'])
  })

  it('does not keep the next submit from its finish, also with the same values', async () => {
    const { w, sent, failed, form } = page()
    form.setFieldErrors({ title: 'Already taken', note: 'Too rude' })
    await settle()
    await submit(w)
    expect(sent).toHaveLength(1)
    expect(failed).toHaveLength(0)
    expect(help(w, 'f_title')).toEqual([])
    expect(help(w, 'f_note')).toEqual([])
  })

  it('is cleared for one field and for all by clearValidate, by an empty message, and by resetFields', async () => {
    const { w, form } = page()
    const all = { title: 'a', 'address.city': 'b', note: 'c' }
    form.setFieldErrors(all)
    form.clearValidate(['title'])
    await settle()
    expect(form.getFieldErrors().map((e) => e.errors[0])).toEqual(['b', 'c'])
    form.setFieldErrors({ 'address.city': [] })
    expect(form.getFieldErrors().map((e) => e.errors[0])).toEqual(['c'])
    form.clearValidate()
    expect(form.getFieldErrors()).toEqual([])
    form.setFieldErrors(all)
    form.resetFields([['address', 'city']])
    expect(form.getFieldErrors().map((e) => e.errors[0])).toEqual(['a', 'c'])
    form.resetFields()
    await settle()
    expect(form.getFieldErrors()).toEqual([])
    expect(help(w, 'f_note')).toEqual([])
  })

  it('replaces the messages of the fields it names and leaves the others', () => {
    const { form } = page()
    form.setFieldErrors({ title: 'a', note: 'b' })
    form.setFieldErrors({ title: 'c' })
    expect(form.getFieldErrors().map((e) => e.errors)).toEqual([['c'], ['b']])
  })

  it('returns the names that no field has, and says so in development', () => {
    vi.stubEnv('NODE_ENV', 'development')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { form } = page()
    const result = form.setFieldErrors({ title: 'a', 'address.zip': ['No such zip', 'Really'], constructor: 'odd' })
    expect(result).toEqual({ unknown: { 'address.zip': ['No such zip', 'Really'], constructor: ['odd'] }, stale: {} })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]![0]).toContain('"address.zip", "constructor"')
    expect(form.getFieldErrors()).toHaveLength(1)
  })
})

describe('IForm setFieldErrors, focus and summary', () => {
  it('focuses the first field in the order of the page, not of the answer', async () => {
    const { form } = page()
    form.setFieldErrors({ note: 'c', 'address.city': 'b' })
    await settle()
    expect(document.activeElement?.id).toBe('f_address_city')
  })

  it('focuses a field that the page enables again after the call', async () => {
    const saving = ref(true)
    const model = reactive({ title: 'Dune' })
    const w = mountForm(`<IForm :model="model" :disabled="saving" name="f"><IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem></IForm>`, () => ({ model, saving }))
    // jsdom, unlike a browser, focuses an input in a disabled fieldset, so look at the moment of the focus.
    let disabled: boolean | undefined
    w.get('#f_title').element.addEventListener('focus', () => (disabled = w.get('fieldset').element.disabled))
    api(w).setFieldErrors({ title: 'Already taken' })
    saving.value = false
    await settle()
    expect(disabled).toBe(false)
  })

  it('waits with the focus for a form that is enabled again only later', async () => {
    const saving = ref(true)
    const model = reactive({ title: 'Dune' })
    const w = mountForm('<IForm :model="model" name="f" :disabled="saving"><IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem></IForm>', () => ({ model, saving }))
    const focused = vi.fn()
    w.get('#f_title').element.addEventListener('focus', focused)
    api(w).setFieldErrors({ title: 'Taken' })
    await settle()
    expect(focused).not.toHaveBeenCalled()
    saving.value = false
    await settle()
    expect(focused).toHaveBeenCalledTimes(1)
  })

  it('leaves the focus alone when it only clears, or when no field is named', async () => {
    const { form } = page()
    form.setFieldErrors({ title: [] })
    form.setFieldErrors({ nothing: 'x' })
    await settle()
    expect(document.activeElement).toBe(document.body)
  })

  it('fills the error summary, focuses its heading, and follows the edits', async () => {
    const { w, form } = page('error-summary')
    form.setFieldErrors({ note: 'Too rude', title: ['Already taken', 'Too common'] })
    await settle()
    const rows = () => w.findAll('[data-part="summary"] li').map((li) => li.text())
    expect(rows()).toEqual(['Title: Already taken', 'Note: Too rude'])
    expect(document.activeElement).toBe(w.get('[data-part="summary-title"]').element)
    await w.get('#f_title').setValue('Dune 2')
    expect(rows()).toEqual(['Note: Too rude'])
    await w.get('#f_note').setValue('kind')
    expect(w.find('[data-part="summary"]').exists()).toBe(false)
  })

  it('lets a page build its own summary: getFieldErrors names the source and is reactive', async () => {
    const { w, model, form } = page()
    const own = computed(() => form.getFieldErrors().map((e) => `${e.source} ${e.name.join('.')}: ${e.errors.join(', ')}`))
    expect(own.value).toEqual([])
    model.title = ''
    await submit(w)
    form.setFieldErrors({ note: 'Too rude', 'address.city': 'Unknown city' })
    expect(own.value).toEqual(['rule title: Please enter Title', 'server address.city: Unknown city', 'server note: Too rude'])
    expect(form.getFieldErrors(['note'])).toHaveLength(1)
    // The focus left the title, whose rules run again.
    await settle()
    await w.get('#f_note').setValue('kind')
    expect(own.value).toHaveLength(2)
  })
})

describe('IForm setFieldErrors, an answer that comes late', () => {
  it('shows it when nothing changed since the values were sent', async () => {
    const { w, sent, form } = page()
    await submit(w)
    expect(form.setFieldErrors({ title: 'Already taken' }, sent[0])).toEqual({ unknown: {}, stale: {} })
    await settle()
    expect(help(w, 'f_title')).toEqual(['Already taken'])
    expect(document.activeElement?.id).toBe('f_title')
  })

  it('refuses the errors of a field that was edited, shows the others, and does not move the focus of the person who types', async () => {
    const { w, sent, form } = page()
    await submit(w)
    const city = w.get<HTMLInputElement>('#f_address_city')
    city.element.focus()
    await city.setValue('Da Nang')
    expect(form.setFieldErrors({ 'address.city': 'Unknown city', title: 'Already taken', zip: 'z' }, sent[0])).toEqual({ unknown: { zip: ['z'] }, stale: { 'address.city': ['Unknown city'] } })
    await settle()
    expect(help(w, 'f_address_city')).toEqual([])
    expect(help(w, 'f_title')).toEqual(['Already taken'])
    expect(document.activeElement?.id).toBe('f_address_city')
  })

  it('shows an error whose value was changed and put back, because it is true again', async () => {
    const { model, sent, form, w } = page()
    await submit(w)
    model.title = 'x'
    await nextTick()
    model.title = 'Dune'
    await nextTick()
    expect(form.setFieldErrors({ title: 'Already taken' }, sent[0]).stale).toEqual({})
  })

  it('refuses all of it when the form was submitted again, also while that submit is still checked', async () => {
    const { w, sent, form } = page()
    await submit(w)
    await w.get('form').trigger('submit')
    expect(form.setFieldErrors({ title: 'old' }, sent[0])).toEqual({ unknown: {}, stale: { title: ['old'] } })
    await settle()
    expect(sent).toHaveLength(2)
    expect(form.setFieldErrors({ title: 'old', zip: 'z' }, sent[0])).toEqual({ unknown: {}, stale: { title: ['old'], zip: ['z'] } })
    expect(form.getFieldErrors()).toEqual([])
    expect(form.setFieldErrors({ title: 'new' }, sent[1]).stale).toEqual({})
    expect(form.getFieldErrors()).toHaveLength(1)
  })

  it('refuses it after a reset of the form', async () => {
    const { w, sent, form } = page()
    await submit(w)
    form.resetFields()
    expect(form.setFieldErrors({ title: 'old' }, sent[0]).stale).toEqual({ title: ['old'] })
  })

  it('knows the values although the page keeps them in a ref or changes them', async () => {
    const { w, sent, form } = page()
    await submit(w)
    const kept = ref(sent[0]!)
    kept.value.title = 'changed by the page for its request'
    expect(form.setFieldErrors({ title: 'Already taken' }, kept.value).stale).toEqual({})
  })

  it('refuses a copy of the values, and says so in development', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { w, sent, form } = page()
    await submit(w)
    expect(form.setFieldErrors({ title: 'x' }, { ...sent[0] }).stale).toEqual({ title: ['x'] })
    expect(warn.mock.calls[0]![0]).toContain('finish')
  })
})

describe('IForm setFieldErrors, rows of a list', () => {
  /** `by`: the key of the rows, their id or their index. */
  function rows(by: 'row.id' | 'i', names = ['a', 'b', 'c']) {
    const model = reactive({ rows: names.map((title, i) => ({ id: i + 1, title })) })
    const sent: Array<Record<string, unknown>> = []
    const w = mountForm(
      `<IForm :model="model" name="f" @finish="(v) => sent.push(v)">
        <IFormItem v-for="(row, i) in model.rows" :key="${by}" :label="'Row ' + i" :name="['rows', i, 'title']"><IInput v-model="row.title" /></IFormItem>
      </IForm>`,
      () => ({ model, sent }),
    )
    const shown = () => Object.fromEntries(api(w).getFieldErrors().map((e) => [e.name.join('.'), e.errors[0]]))
    return { w, model, sent, form: api(w), shown }
  }

  it('finds a row by its index in the name', () => {
    const { form, shown } = rows('row.id')
    expect(form.setFieldErrors({ 'rows.1.title': 'bad', 'rows.7.title': 'none' }).unknown).toEqual({ 'rows.7.title': ['none'] })
    expect(shown()).toEqual({ 'rows.1.title': 'bad' })
  })

  it('goes with its row when rows are added, removed or moved, keyed by an id', async () => {
    const { w, model, form, shown } = rows('row.id')
    form.setFieldErrors({ 'rows.1.title': 'bad b' })
    model.rows.unshift({ id: 9, title: 'new' })
    await settle()
    expect(shown()).toEqual({ 'rows.2.title': 'bad b' })
    expect(help(w, 'f_rows_2_title')).toEqual(['bad b'])
    model.rows.reverse()
    await settle()
    expect(shown()).toEqual({ 'rows.1.title': 'bad b' })
    model.rows.splice(1, 1)
    await settle()
    expect(shown()).toEqual({})
  })

  it('goes away rather than stand at another row, keyed by the index', async () => {
    const { model, form, shown } = rows('i')
    form.setFieldErrors({ 'rows.0.title': 'bad a', 'rows.2.title': 'bad c' })
    model.rows.shift()
    await settle()
    expect(shown()).toEqual({})
  })

  it('puts a late answer at the row that was sent under that index', async () => {
    const { w, model, sent, form, shown } = rows('row.id')
    await submit(w)
    model.rows.splice(0, 1)
    await settle()
    expect(form.setFieldErrors({ 'rows.0.title': 'bad a', 'rows.1.title': 'bad b' }, sent[0]).stale).toEqual({ 'rows.0.title': ['bad a'] })
    expect(shown()).toEqual({ 'rows.0.title': 'bad b' })
  })

  it('does the same when all rows hold the same value', async () => {
    const { w, model, sent, form, shown } = rows('row.id', ['', '', ''])
    await submit(w)
    model.rows.splice(0, 1)
    await settle()
    form.setFieldErrors({ 'rows.0.title': 'bad 1', 'rows.2.title': 'bad 3' }, sent[0])
    expect(shown()).toEqual({ 'rows.1.title': 'bad 3' })
  })
})
