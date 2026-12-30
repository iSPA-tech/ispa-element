import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, markRaw, nextTick, reactive, ref, shallowRef } from 'vue'
import { IForm, IFormItem, IInput, IspaElement, type FieldErrors, type FieldErrorsResult, type NamePath, type ShownFieldError, type ValidateErrorInfo } from '../src/index.ts'

type Values = Record<string, unknown>
type FormApi = {
  setFieldErrors(errors: FieldErrors | null | undefined, values?: Values): FieldErrorsResult
  getFieldErrors(names?: NamePath[]): ShownFieldError[]
  validate(names?: NamePath[]): Promise<Values>
  resetFields(names?: NamePath[]): void
  clearValidate(names?: NamePath[]): void
}

const wrappers: Array<{ unmount(): void }> = []
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})
/** Mounts a page. `sent` holds the values of each `finish`, `failed` what each `finishFailed` told. */
function mountPage(template: string, state: Record<string, unknown>) {
  const sent: Values[] = []
  const failed: ValidateErrorInfo[] = []
  const w = mount(
    { components: { IForm, IFormItem, IInput }, setup: () => ({ ...state, sent, failed }), template: template.replace('<IForm', '<IForm name="f" @finish="(v) => sent.push(v)" @finish-failed="(i) => failed.push(i)"') },
    { attachTo: document.body, global: { plugins: [IspaElement] } },
  )
  wrappers.push(w)
  const form = () => w.findComponent({ name: 'IForm' }).vm as unknown as FormApi
  const shown = () => Object.fromEntries(form().getFieldErrors().map((e) => [e.name.join('.'), e.errors[0]]))
  const submit = async () => {
    await w.get('form').trigger('submit')
    await settle()
  }
  return { w, sent, failed, form, shown, submit }
}
const settle = async () => {
  await flushPromises()
  await new Promise((r) => setTimeout(r, 0))
  await flushPromises()
}
const text = (id: string) => document.getElementById(id)!.closest('.i-form-item')!.querySelector('[data-part="help"]')?.textContent ?? ''
/** A promise that the test answers. */
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

const TWO = `<IForm :model="model" :rules="rules">
  <IFormItem label="Title" name="title"><IInput v-model="model.title" /></IFormItem>
  <IFormItem label="Note" name="note"><IInput v-model="model.note" /></IFormItem>
</IForm>`
const two = (rules: Record<string, unknown> = {}) => {
  const model = reactive({ title: 'Dune', note: 'n' })
  return { model, ...mountPage(TWO, { model, rules }) }
}

const ROWS = (key: string) => `<IForm :model="model">
  <IFormItem v-for="(row, i) in model.rows" :key="${key}" :label="'Row ' + i" :name="['rows', i, 'title']"><IInput v-model="row.title" /></IFormItem>
</IForm>`
type Row = { id: number; title: string; price?: number }
const rows = (key: 'row.id' | 'i', titles = ['same', 'same', 'same']) => {
  const model = reactive<{ rows: Row[] }>({ rows: titles.map((title, i) => ({ id: i + 1, title })) })
  return { model, ...mountPage(ROWS(key), { model }) }
}

describe('server errors and rows that hold the same value', () => {
  it.each(['row.id', 'i'] as const)('never stands at another row after a row is removed, keyed by %s', async (key) => {
    const { model, form, shown } = rows(key)
    form().setFieldErrors({ 'rows.0.title': 'about row 1' })
    await settle()
    model.rows.shift()
    await settle()
    expect(shown()).toEqual({})
  })

  it('keyed by the index: goes when rows change places or a row is put before it', async () => {
    const { model, form, shown } = rows('i')
    form().setFieldErrors({ 'rows.0.title': 'about row 1' })
    await settle()
    model.rows.reverse()
    await settle()
    expect(shown()).toEqual({})
    form().setFieldErrors({ 'rows.0.title': 'about row 3' })
    await settle()
    model.rows.unshift({ id: 9, title: 'same' })
    await settle()
    expect(shown()).toEqual({})
  })

  it('keyed by the index: a late answer is not shown at the row that came to its place', async () => {
    const { model, sent, form, shown, submit } = rows('i')
    await submit()
    model.rows.shift()
    await settle()
    expect(form().setFieldErrors({ 'rows.0.title': 'about row 1' }, sent[0]).stale).toEqual({ 'rows.0.title': ['about row 1'] })
    expect(shown()).toEqual({})
  })

  it.each(['row.id', 'i'] as const)('stays when a row is added after it or another row is edited, keyed by %s', async (key) => {
    const { model, form, shown } = rows(key)
    form().setFieldErrors({ 'rows.0.title': 'about row 1' })
    await settle()
    model.rows.push({ id: 9, title: 'same' })
    model.rows[1]!.title = 'other'
    await settle()
    expect(shown()).toEqual({ 'rows.0.title': 'about row 1' })
  })

  it.each(['row.id', 'i'] as const)('stays when the page replaces its rows by copies at an edit, and still goes with its row then, keyed by %s', async (key) => {
    const { model, form, shown } = rows(key)
    form().setFieldErrors({ 'rows.0.title': 'about row 1' })
    await settle()
    for (const price of [1, 2]) {
      model.rows = model.rows.map((row) => ({ ...row, price }))
      await settle()
      expect(shown()).toEqual({ 'rows.0.title': 'about row 1' })
    }
    model.rows = model.rows.slice(1)
    await settle()
    expect(shown()).toEqual({})
  })

  it('follows a row inside a row that moves, and does not stay in the other one', async () => {
    const template = (outer: string) => `<IForm :model="model"><div v-for="(g, i) in model.groups" :key="${outer}">
      <IFormItem v-for="(row, j) in g.rows" :key="j" :name="['groups', i, 'rows', j, 'title']"><IInput v-model="row.title" /></IFormItem></div></IForm>`
    for (const [outer, after] of [['g.id', { 'groups.1.rows.0.title': 'x' }], ['i', {}]] as const) {
      const model = reactive({ groups: [1, 2].map((id) => ({ id, rows: [{ title: '' }] })) })
      const { form, shown } = mountPage(template(outer), { model })
      form().setFieldErrors({ 'groups.0.rows.0.title': 'x' })
      await settle()
      model.groups.reverse()
      await settle()
      expect(shown()).toEqual(after)
    }
  })
})

describe('server errors and several changes in one tick', () => {
  it.each(['row.id', 'i'] as const)('puts an error at the row that has the name after the render, keyed by %s', async (key) => {
    const { model, form, shown } = rows(key, ['a', 'b', 'c'])
    model.rows.reverse()
    form().setFieldErrors({ 'rows.0.title': 'about c' })
    await settle()
    expect(shown()).toEqual({ 'rows.0.title': 'about c' })
    expect(text('f_rows_0_title')).toBe('about c')
    expect((document.activeElement as HTMLInputElement).value).toBe('c')
  })

  it.each(['row.id', 'i'] as const)('does so when the row before it is removed, also with the same values, keyed by %s', async (key) => {
    const { model, form, shown } = rows(key)
    model.rows.shift()
    form().setFieldErrors({ 'rows.0.title': 'about row 2' })
    await settle()
    expect(shown()).toEqual({ 'rows.0.title': 'about row 2' })
    expect(model.rows[0]!.id).toBe(2)
  })

  it('gives back a late answer that comes between the move of the rows and the render', async () => {
    const { model, sent, form, shown, submit } = rows('row.id', ['a', 'b', 'c'])
    await submit()
    model.rows.reverse()
    expect(form().setFieldErrors({ 'rows.0.title': 'about a' }, sent[0]).stale).toEqual({ 'rows.0.title': ['about a'] })
    await settle()
    expect(shown()).toEqual({})
  })

  it('does not know a row that has no field yet, and shows it after the render', async () => {
    const { model, form } = rows('row.id')
    model.rows.push({ id: 9, title: 'new' })
    expect(form().setFieldErrors({ 'rows.3.title': 'x' }).unknown).toEqual({ 'rows.3.title': ['x'] })
    await nextTick()
    expect(form().setFieldErrors({ 'rows.3.title': 'x' }).unknown).toEqual({})
  })

  it('goes when its value is edited in the same tick, and neither shows nor takes the focus', async () => {
    const { model, form, shown } = two()
    form().setFieldErrors({ title: 'Taken' })
    model.title = 'Dune 2'
    await settle()
    expect(shown()).toEqual({})
    expect(document.activeElement).toBe(document.body)
  })

  it('goes, without the focus, when the page clears or resets in the same tick', async () => {
    const { form, shown } = two()
    form().setFieldErrors({ title: 'Taken' })
    form().clearValidate()
    form().setFieldErrors({ note: 'Rude' })
    form().resetFields()
    await settle()
    expect(shown()).toEqual({})
    expect(document.activeElement).toBe(document.body)
  })

  it('takes the last of several calls', async () => {
    const { form, shown } = two()
    form().setFieldErrors({ title: 'first', note: 'n' })
    form().setFieldErrors({ title: 'second' })
    form().setFieldErrors({ note: [] })
    await settle()
    expect(shown()).toEqual({ title: 'second' })
    expect(document.activeElement?.id).toBe('f_title')
  })
})

describe('server errors of a form that changes', () => {
  it('a field that is added above keeps the error of the others, and one that leaves and returns has none', async () => {
    const fields = ref(['b', 'c'])
    const model = reactive<Values>({ a: '1', b: '2', c: '3' })
    const { form, shown } = mountPage(`<IForm :model="model"><IFormItem v-for="n in fields" :key="n" :name="n"><IInput v-model="model[n]" /></IFormItem></IForm>`, { model, fields })
    form().setFieldErrors({ b: 'bad b', c: 'bad c' })
    await settle()
    fields.value = ['a', 'b', 'c']
    await settle()
    expect(shown()).toEqual({ b: 'bad b', c: 'bad c' })
    form().setFieldErrors({ a: 'bad a' })
    expect(Object.keys(shown())).toEqual(['a', 'b', 'c'])
    fields.value = ['a', 'c']
    await settle()
    fields.value = ['a', 'b', 'c']
    await settle()
    expect(shown()).toEqual({ a: 'bad a', c: 'bad c' })
  })

  it('tells about a field that is not mounted, and about one that left while the page waited', async () => {
    const step = ref(1)
    const model = reactive({ title: 'Dune', note: 'n', other: 'o' })
    const { sent, form, shown, submit } = mountPage(
      `<IForm :model="model"><IFormItem v-if="step === 1" name="title"><IInput v-model="model.title" /></IFormItem><IFormItem name="note"><IInput v-model="model.note" /></IFormItem>
       <IFormItem v-if="step === 2" name="other"><IInput v-model="model.other" /></IFormItem></IForm>`,
      { model, step },
    )
    await submit()
    step.value = 2
    await settle()
    expect(form().setFieldErrors({ title: 'Taken', other: 'x', note: 'Rude' }, sent[0])).toEqual({ unknown: { other: ['x'] }, stale: { title: ['Taken'] } })
    expect(form().setFieldErrors({ title: 'Taken' })).toEqual({ unknown: { title: ['Taken'] }, stale: {} })
    expect(shown()).toEqual({ note: 'Rude' })
  })

  it('a form that is mounted again, as in a modal that was closed, does not take the answer to the one before', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const open = ref(true)
    const model = reactive({ title: 'Dune' })
    const { sent, form, shown, submit } = mountPage(`<div><IForm v-if="open" :model="model"><IFormItem name="title"><IInput v-model="model.title" /></IFormItem></IForm></div>`, { model, open })
    await submit()
    const old = form()
    open.value = false
    await settle()
    // The page can still hold the method of the form that is gone.
    expect(old.setFieldErrors({ title: 'old' }, sent[0]).stale).toEqual({ title: ['old'] })
    open.value = true
    await settle()
    expect(form().setFieldErrors({ title: 'old' }, sent[0])).toEqual({ unknown: {}, stale: { title: ['old'] } })
    expect(warn.mock.calls.at(-1)![0]).toContain('finish of this form')
    await settle()
    expect(shown()).toEqual({})
    expect(document.activeElement).toBe(document.body)
  })
})

describe('server errors and another record in the same form', () => {
  const page = () => {
    const model = shallowRef(reactive({ id: 1, title: 'Dune', note: 'n' }))
    return { model, ...mountPage(TWO, { model, rules: {} }) }
  }
  it('neither keeps an error nor takes a late one, although the field holds the same value', async () => {
    const { model, sent, form, shown, submit } = page()
    await submit()
    form().setFieldErrors({ note: 'about 1' }, sent[0])
    await settle()
    model.value = reactive({ id: 2, title: 'Dune', note: 'n' })
    await settle()
    expect(shown()).toEqual({})
    expect(form().setFieldErrors({ note: 'about 1' }, sent[0]).stale).toEqual({ note: ['about 1'] })
  })

  it('keeps it when the page makes a new model of the same values at each render', async () => {
    const [title, note, tick] = [ref('Dune'), ref('n'), ref(0)]
    const { sent, form, shown, submit } = mountPage(
      `<div>{{ tick }}<IForm :model="{ title, note }"><IFormItem name="title"><IInput v-model="title" /></IFormItem><IFormItem name="note"><IInput v-model="note" /></IFormItem></IForm></div>`,
      { title, note, tick },
    )
    await submit()
    tick.value++
    await settle()
    expect(form().setFieldErrors({ title: 'Taken' }, sent[0]).stale).toEqual({})
    tick.value++
    await settle()
    expect(shown()).toEqual({ title: 'Taken' })
    title.value = 'x'
    await settle()
    expect(shown()).toEqual({})
  })
})

describe('server errors and requests that wait', () => {
  /** The page of the documentation: it sends the values of each `finish` and gives the answer to the form. */
  function requests() {
    const answers: Array<ReturnType<typeof deferred<FieldErrors>>> = []
    const results: FieldErrorsResult[] = []
    const made = two({ title: [{ required: true }] })
    const push = made.sent.push.bind(made.sent)
    made.sent.push = (values: Values) => {
      const answer = deferred<FieldErrors>()
      const at = answers.push(answer) - 1
      void answer.promise.then((errors) => (results[at] = made.form().setFieldErrors(errors, values)))
      return push(values)
    }
    return { ...made, answers, results }
  }

  it('two answers in the reverse order: only the one to the newest submit is shown', async () => {
    const { model, answers, results, submit, shown } = requests()
    await submit()
    model.title = 'Dune 2'
    await submit()
    answers[1]!.resolve({ title: 'new' })
    await settle()
    answers[0]!.resolve({ title: 'old', note: 'old' })
    await settle()
    expect(shown()).toEqual({ title: 'new' })
    expect(results).toEqual([{ unknown: {}, stale: { title: ['old'], note: ['old'] } }, { unknown: {}, stale: {} }])
  })

  it('a reset while the page waits: nothing is shown and the focus stays', async () => {
    const { form, answers, results, submit, shown } = requests()
    await submit()
    form().resetFields()
    answers[0]!.resolve({ title: 'old' })
    await settle()
    expect([shown(), results[0]!.stale]).toEqual([{}, { title: ['old'] }])
    expect(document.activeElement).toBe(document.body)
  })

  it('a reset of one field while the page waits: the others are shown, and this one when it holds the value that was sent', async () => {
    const { model, form, sent, submit, shown } = two()
    model.title = 'Dune 2'
    await settle()
    await submit()
    form().resetFields(['title', 'note'])
    await settle()
    expect(form().setFieldErrors({ title: 'about Dune 2', note: 'Rude' }, sent[0]).stale).toEqual({ title: ['about Dune 2'] })
    expect(shown()).toEqual({ note: 'Rude' })
  })

  it('a newer submit that the rules refuse: the old answer is not shown, and the person can submit again', async () => {
    const { model, answers, results, failed, submit, shown, sent } = requests()
    await submit()
    model.title = ''
    await submit()
    expect(failed).toHaveLength(1)
    model.title = 'Dune'
    answers[0]!.resolve({ title: 'old', note: 'old' })
    await settle()
    expect(results[0]!.stale).toEqual({ title: ['old'], note: ['old'] })
    expect(shown()).not.toHaveProperty('note')
    await submit()
    expect(sent).toHaveLength(2)
    answers[1]!.resolve({ note: 'new' })
    await settle()
    expect(shown()).toEqual({ note: 'new' })
  })
})

describe('server errors beside the rules', () => {
  it('a submit that a rule refuses keeps the errors of the other fields, because no server was asked', async () => {
    const { model, failed, form, submit, shown } = two({ title: [{ required: true }] })
    form().setFieldErrors({ title: 'Taken', note: 'Rude' })
    await settle()
    model.title = ''
    await submit()
    expect(failed[0]!.errorFields.map((f) => f.name)).toEqual([['title']])
    expect(shown()).toEqual({ title: 'Please enter Title', note: 'Rude' })
    expect(form().getFieldErrors().map((e) => e.source)).toEqual(['rule', 'server'])
    expect(document.activeElement?.id).toBe('f_title')
    model.title = 'Dune 2'
    await submit()
    expect(shown()).toEqual({})
  })

  it('errors without values that come while a newer submit is checked are gone at its finish', async () => {
    const gate = deferred<void>()
    const { w, sent, form, shown } = two({ title: [{ validator: () => gate.promise }] })
    await w.get('form').trigger('submit')
    form().setFieldErrors({ note: 'Rude' })
    gate.resolve()
    await settle()
    expect(sent).toHaveLength(1)
    expect(shown()).toEqual({})
  })

  it('is not shown for the time of a slow check at a field that a rule had refused', async () => {
    const checks: Array<ReturnType<typeof deferred<string>>> = []
    const { w, form, shown } = two({ title: [{ validator: async () => { const check = deferred<string>(); checks.push(check); const said = await check.promise; if (said) throw said } }] })
    void form().validate()
    await settle()
    checks[0]!.resolve('Refused by the rule')
    await settle()
    form().setFieldErrors({ title: 'Refused by the server' })
    void form().validate()
    await settle()
    const live = () => w.get('#f_title').element.closest('.i-form-item')!.querySelector('[data-part="live"]')!.textContent
    expect([shown(), live()]).toEqual([{}, 'Refused by the rule'])
    checks[1]!.resolve('')
    await settle()
    expect([shown(), live()]).toEqual([{ title: 'Refused by the server' }, 'Refused by the server'])
    // No rule refuses it now, so it stands during the next check.
    void form().validate()
    await settle()
    expect(shown()).toEqual({ title: 'Refused by the server' })
    checks[2]!.resolve('')
  })

  it('changes nothing for validations that overlap: outOfDate comes as before, and the error stays', async () => {
    const checks: Array<ReturnType<typeof deferred<void>>> = []
    const { form, shown } = two({ title: [{ validator: () => { const check = deferred<void>(); checks.push(check); return check.promise } }] })
    const first = form().validate().catch((e: ValidateErrorInfo) => e.outOfDate)
    form().setFieldErrors({ note: 'Rude' })
    const second = form().validate()
    checks.forEach((check) => check.resolve())
    await expect(first).resolves.toBe(true)
    await expect(second).resolves.toEqual({ title: 'Dune', note: 'n' })
    expect(shown()).toEqual({ note: 'Rude' })
  })

  it('an answer is about the values of the last round, also when somebody typed during the submit', async () => {
    const checks: Array<ReturnType<typeof deferred<void>>> = []
    const { w, model, sent, form, shown } = two({ title: [{ validator: () => { const check = deferred<void>(); checks.push(check); return check.promise } }] })
    await w.get('form').trigger('submit')
    model.title = 'Dune 2'
    checks[0]!.resolve()
    await settle()
    expect(sent).toHaveLength(0)
    checks[1]!.resolve()
    await settle()
    expect(sent).toEqual([{ title: 'Dune 2', note: 'n' }])
    expect(form().setFieldErrors({ title: 'about Dune 2' }, sent[0]).stale).toEqual({})
    expect(shown()).toEqual({ title: 'about Dune 2' })
  })

  it('a submit that gives up with outOfDate leaves the errors, and drops the older answer', async () => {
    let n = 0
    const model = reactive({ title: 'Dune', note: 'n', count: 0 })
    const rule = ref<unknown[]>([])
    const { sent, failed, form, shown, submit } = mountPage(
      `<IForm :model="model"><IFormItem name="title" :rules="rule"><IInput v-model="model.title" /></IFormItem><IFormItem name="count"><i>{{ model.count }}</i></IFormItem><IFormItem name="note"><IInput v-model="model.note" /></IFormItem></IForm>`,
      { model, rule },
    )
    await submit()
    form().setFieldErrors({ note: 'Rude' }, sent[0])
    rule.value = [{ validator: async () => void (model.count = ++n) }]
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    try {
      const form = document.querySelector('form')!
      form.dispatchEvent(new Event('submit', { cancelable: true }))
      await vi.advanceTimersByTimeAsync(120_000)
    } finally {
      vi.useRealTimers()
    }
    expect(failed.map((info) => info.outOfDate)).toEqual([true])
    expect(shown()).toEqual({ note: 'Rude' })
    expect(form().setFieldErrors({ note: 'old' }, sent[0]).stale).toEqual({ note: ['old'] })
  })
})

describe('server errors, the rest', () => {
  it('goes at an edit in a model that is not reactive, and leaves the others', async () => {
    const model = markRaw({ title: 'Dune', note: 'n' })
    const { w, form, shown, sent, submit } = mountPage(TWO, { model, rules: {} })
    await submit()
    form().setFieldErrors({ title: 'Taken', note: 'Rude' }, sent[0])
    await settle()
    expect(shown()).toEqual({ title: 'Taken', note: 'Rude' })
    await w.get('#f_title').setValue('Dune 2')
    await settle()
    expect(model.title).toBe('Dune 2')
    expect(shown()).toEqual({ note: 'Rude' })
    expect(form().setFieldErrors({ title: 'old' }, sent[0]).stale).toEqual({ title: ['old'] })
  })

  it('focuses the first field that can take the focus', async () => {
    const model = reactive({ title: 'Dune', note: 'n' })
    const { form } = mountPage(`<IForm :model="model"><IFormItem name="title"><IInput v-model="model.title" disabled /></IFormItem><IFormItem name="note"><IInput v-model="model.note" /></IFormItem></IForm>`, { model })
    form().setFieldErrors({ title: 'Taken', note: 'Rude' })
    await settle()
    expect(document.activeElement?.id).toBe('f_note')
  })

  it('a refused submit focuses the first field of the page, also when that one came later', async () => {
    const more = ref(false)
    const model = reactive({ title: '', note: '' })
    const { submit } = mountPage(
      `<IForm :model="model"><IFormItem v-if="more" name="title" required><IInput v-model="model.title" /></IFormItem><IFormItem name="note" required><IInput v-model="model.note" /></IFormItem></IForm>`,
      { model, more },
    )
    more.value = true
    await settle()
    await submit()
    expect(document.activeElement?.id).toBe('f_title')
  })

  it('takes a missing list of errors as none, and says so in development', () => {
    vi.stubEnv('NODE_ENV', 'development')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { form } = two()
    expect(form().setFieldErrors(null)).toEqual({ unknown: {}, stale: {} })
    expect(form().setFieldErrors(undefined)).toEqual({ unknown: {}, stale: {} })
    expect(warn).toHaveBeenCalledTimes(2)
    // An empty PHP array is written as a list.
    expect(form().setFieldErrors([] as unknown as FieldErrors)).toEqual({ unknown: {}, stale: {} })
    expect(warn).toHaveBeenCalledTimes(2)
  })
})

describe('server errors, what the review found', () => {
  const plainRows = (key: string, list: Row[]) => {
    const model = reactive({ rows: list })
    return { model, ...mountPage(ROWS(key), { model }) }
  }
  const x = (...ids: number[]): Row[] => ids.map((id) => ({ id, title: 'x' }))

  it.each(['row.id', 'i'] as const)('P0-1: does not go to a new row with the same value, keyed by %s', async (key) => {
    for (const change of [
      (m: { rows: Row[] }) => (m.rows = x(11, 12)),
      (m: { rows: Row[] }) => (m.rows[0] = { id: 9, title: 'x' }),
    ]) {
      const { model, sent, form, shown, submit } = plainRows(key, x(1, 2))
      await submit()
      form().setFieldErrors({ 'rows.0.title': 'about 1' }, sent[0])
      await settle()
      change(model)
      await settle()
      expect(shown()).toEqual({})
      expect(form().setFieldErrors({ 'rows.0.title': 'about 1' }, sent[0]).stale).toEqual({ 'rows.0.title': ['about 1'] })
    }
  })

  it.each([null, 0, '', 'new'])('P0-1: rows that are not saved yet share the id %j, which tells none from the other', async (id) => {
    const model = reactive({ rows: ['a', 'b', 'c'].map((note) => ({ id, title: 'x', note })) })
    const { sent, form, shown, submit } = mountPage(ROWS('i'), { model })
    await submit()
    form().setFieldErrors({ 'rows.0.title': 'about a' }, sent[0])
    await settle()
    model.rows.splice(0, 1)
    await settle()
    expect(shown()).toEqual({})
    expect(form().setFieldErrors({ 'rows.0.title': 'about a' }, sent[0]).stale).toEqual({ 'rows.0.title': ['about a'] })
  })

  it('P0-1: a field that the page keys anew does not take the error of the one before', async () => {
    const [id, model] = [ref(1), reactive({ title: 'x' })]
    const { form, shown } = mountPage(`<IForm :model="model"><IFormItem :key="id" name="title"><IInput v-model="model.title" /></IFormItem></IForm>`, { model, id })
    form().setFieldErrors({ title: 'about 1' })
    await settle()
    id.value = 2
    await settle()
    expect(shown()).toEqual({})
  })

  it('P0-1: goes with its row when the page replaces the rows by copies in another order', async () => {
    for (const [key, after] of [['row.id', { 'rows.1.title': 'about 1' }], ['i', {}]] as const) {
      const { model, form, shown } = plainRows(key, x(1, 2))
      form().setFieldErrors({ 'rows.0.title': 'about 1' })
      await settle()
      model.rows = model.rows.map((row) => ({ ...row })).reverse()
      await settle()
      expect(shown()).toEqual(after)
    }
  })

  it('P0-2: does not go with an item that gets another name', async () => {
    const [locale, model] = [ref('en'), reactive({ t: { en: { title: 'x' }, vi: { title: 'x' } } as Record<string, { title: string }> })]
    const { sent, form, shown, submit } = mountPage(`<IForm :model="model"><IFormItem :name="['t', locale, 'title']"><IInput v-model="model.t[locale].title" /></IFormItem></IForm>`, { model, locale })
    await submit()
    form().setFieldErrors({ 't.en.title': 'about en' }, sent[0])
    await settle()
    locale.value = 'vi'
    await settle()
    expect(shown()).toEqual({})
    expect(form().setFieldErrors({ 't.en.title': 'about en' }, sent[0]).stale).toEqual({ 't.en.title': ['about en'] })
  })

  it('P0-2: does not stand at another field of a form whose items are keyed by the index', async () => {
    const [names, model] = [ref(['b', 'c']), reactive<Values>({ a: '', b: '', c: '' })]
    const { form, shown } = mountPage(`<IForm :model="model"><IFormItem v-for="(n, i) in names" :key="i" :name="n"><IInput v-model="model[n]" /></IFormItem></IForm>`, { model, names })
    form().setFieldErrors({ b: 'about b' })
    await settle()
    names.value = ['a', 'b', 'c']
    await settle()
    expect(shown()).not.toHaveProperty('a')
    expect(shown()).not.toHaveProperty('c')
  })

  it.each([
    ['the model', () => ({ id: 1, title: 'Dune', note: '' }), (m: Values) => Object.assign(m, { id: 2, title: 'Emma', note: '' }), 'note'],
    ['a new record', () => ({ title: '', note: '' }), (m: Values) => Object.assign(m, { id: 2, title: 'Emma', note: '' }), 'note'],
    ['an object in it', () => ({ book: { id: 1, note: '' } }), (m: Values) => (m.book = { id: 2, note: '' }), 'book.note'],
  ] as const)('P0-3: another record in the same model is known by its id: %s', async (_, first, second, name) => {
    const model = reactive<Values>(first())
    const item = name === 'note' ? '<IFormItem name="note"><IInput v-model="model.note" /></IFormItem>' : `<IFormItem :name="['book', 'note']"><IInput v-model="model.book.note" /></IFormItem>`
    const { sent, form, shown, submit } = mountPage(`<IForm :model="model">${item}</IForm>`, { model })
    await submit()
    form().setFieldErrors({ [name]: 'about 1' }, sent[0])
    await settle()
    second(model)
    await settle()
    expect(shown()).toEqual({})
    expect(form().setFieldErrors({ [name]: 'about 1' }, sent[0]).stale).toEqual({ [name]: ['about 1'] })
  })

  it('P0-3: without an id, resetFields() before the new record refuses the answer; clearValidate() only clears', async () => {
    const { model, sent, form, submit } = two()
    await submit()
    form().clearValidate()
    expect(form().setFieldErrors({ note: 'x' }, sent[0]).stale).toEqual({})
    form().resetFields()
    Object.assign(model, { title: 'Emma', note: 'n' })
    await settle()
    expect(form().setFieldErrors({ note: 'about 1' }, sent[0]).stale).toEqual({ note: ['about 1'] })
  })

  it('keeps the errors of a record with an id when the page makes a new model at an edit', async () => {
    const model = shallowRef(reactive({ id: 1, title: 'Dune', note: 'n' }))
    const { form, shown } = mountPage(TWO, { model, rules: {} })
    form().setFieldErrors({ title: 'Taken', note: 'Rude' })
    await settle()
    model.value = reactive({ ...model.value, title: 'Dune 2' })
    await settle()
    expect(shown()).toEqual({ note: 'Rude' })
  })

  it('P1-1: a refused submit tries the next field when the first one cannot take the focus', async () => {
    const [more, model] = [ref(false), reactive({ title: '', note: '' })]
    const { submit } = mountPage(
      `<IForm :model="model"><IFormItem v-if="more" name="title" required><IInput v-model="model.title" disabled /></IFormItem><IFormItem name="note" required><IInput v-model="model.note" /></IFormItem></IForm>`,
      { model, more },
    )
    more.value = true
    await settle()
    await submit()
    expect(document.activeElement?.id).toBe('f_note')
  })

  it.each(['title', 'note'])('P1-1: a refused submit focuses the field of the panel that KeepAlive shows: %s', async (last) => {
    const model = reactive<Values>({ title: '', note: '' })
    const panel = (name: string) => defineComponent({ components: { IFormItem, IInput }, setup: () => ({ model, name }), template: `<IFormItem :name="name" required><IInput v-model="model[name]" /></IFormItem>` })
    const [panels, on] = [{ title: panel('title'), note: panel('note') } as Record<string, object>, ref('title')]
    const { submit } = mountPage(`<IForm :model="model"><KeepAlive><component :is="panels[on]" /></KeepAlive></IForm>`, { model, panels: markRaw(panels), on })
    for (const name of ['note', 'title', last]) {
      on.value = name
      await settle()
    }
    await submit()
    expect(document.activeElement?.id).toBe(`f_${last}`)
  })

  it('P2-1: leaves the focus with a person who works outside the form, or in a field that came later', async () => {
    const [more, model] = [ref(false), reactive({ title: 'Dune', note: 'n' })]
    const { w, sent, form, submit } = mountPage(
      `<div><input id="search" /><IForm :model="model"><IFormItem name="title"><IInput v-model="model.title" /></IFormItem><IFormItem v-if="more" name="note"><IInput v-model="model.note" /></IFormItem></IForm></div>`,
      { model, more },
    )
    await submit()
    more.value = true
    await settle()
    for (const id of ['search', 'f_note']) {
      w.get<HTMLInputElement>(`#${id}`).element.focus()
      form().setFieldErrors({ title: 'Taken' }, sent[0])
      await settle()
      expect(document.activeElement?.id).toBe(id)
    }
    ;(document.activeElement as HTMLElement).blur()
    form().setFieldErrors({ title: 'Taken' }, sent[0])
    await settle()
    expect(document.activeElement?.id).toBe('f_title')
  })

  it.each([true, false])('P2-1: a form that is enabled much later does not fetch the focus back, with values: %s', async (withValues) => {
    const [saving, model] = [ref(false), reactive({ title: 'Dune', note: 'n' })]
    const { w, sent, form, submit } = mountPage(`<div><input id="search" /><IForm :model="model" :disabled="saving"><IFormItem name="title"><IInput v-model="model.title" /></IFormItem></IForm></div>`, { model, saving })
    await submit()
    saving.value = true
    await settle()
    form().setFieldErrors({ title: 'Taken' }, withValues ? sent[0] : undefined)
    await settle()
    w.get<HTMLInputElement>('#search').element.focus()
    saving.value = false
    await settle()
    expect(document.activeElement?.id).toBe('search')
  })

  it('P2-2: gives back all errors for the object of validate(), and names that case in development', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { form } = two()
    expect(form().setFieldErrors({ title: 'x' }, await form().validate()).stale).toEqual({ title: ['x'] })
    expect(warn.mock.calls[0]![0]).toContain('validate()')
  })

  it('P2-2: a button outside the form submits it through its element, and the values of finish are accepted', async () => {
    const { w, sent, form, shown } = two()
    ;(w.findComponent({ name: 'IForm' }).vm.$el as HTMLFormElement).requestSubmit()
    await settle()
    expect(form().setFieldErrors({ title: 'Taken' }, sent[0]).stale).toEqual({})
    expect(shown()).toEqual({ title: 'Taken' })
  })

  it('P3-1: stays with a row that has an id when the rows are replaced by copies and one is added', async () => {
    const { model, form, shown } = plainRows('row.id', x(1, 2))
    form().setFieldErrors({ 'rows.0.title': 'about 1' })
    await settle()
    model.rows = [...model.rows.map((row) => ({ ...row })), { id: 3, title: 'x' }]
    await settle()
    expect(shown()).toEqual({ 'rows.0.title': 'about 1' })
  })

  it('P3-2: stays when the model is replaced once by an equal one and another field is edited then', async () => {
    const model = shallowRef(reactive({ title: 'Dune', note: 'n' }))
    const { form, shown } = mountPage(TWO, { model, rules: {} })
    form().setFieldErrors({ note: 'Rude' })
    await settle()
    model.value = reactive({ ...model.value })
    await settle()
    model.value.title = 'Dune 2'
    await settle()
    expect(shown()).toEqual({ note: 'Rude' })
  })
  it('P3-6: does not focus a new form that has the ids of the one that got the errors', async () => {
    const [id, model] = [ref(1), reactive({ title: 'Dune', note: 'n' })]
    const { form } = mountPage(TWO.replace('<IForm', '<IForm :key="id"'), { model, id, rules: {} })
    form().setFieldErrors({ title: 'Taken' })
    id.value = 2
    await settle()
    expect(document.activeElement).toBe(document.body)
  })
})
