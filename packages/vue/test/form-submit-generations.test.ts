import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
import { IForm, IFormItem, IInput } from '../src/index.ts'

// VALIDATE-2: every submit has its own generation. A reset, an unmount and a newer submit end the one that waits, and an answer
// that comes after that changes nothing. The checks of the title and of the note wait until the test answers them.

type Model = { title: string; note: string }
type Field = keyof Model
type FormApi = { validate(names?: string[]): Promise<unknown>; resetFields(names?: string[]): void }
type Check = { value: unknown; answer: (error?: string) => void }

const VALUES = { title: 'a', note: 'b' }
const refused = (values: Partial<Model>, ...fields: Array<[Field, string]>) =>
  ['finishFailed', { values, errorFields: fields.map(([name, error]) => ({ name: [name], errors: [error], warnings: [] })), outOfDate: false }]

const wrappers: Array<{ unmount(): void }> = []
let complaints: ReturnType<typeof vi.spyOn>[] = []
beforeEach(() => void (complaints = [vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')]))
afterEach(() => {
  for (const spy of complaints) {
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  }
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await flushPromises()
    await new Promise((r) => setTimeout(r, 0))
  }
}

function setup(onSubmit: (tools: { form: FormApi; model: Model; submit: () => void }) => void = () => {}) {
  const model = reactive({ ...VALUES })
  const form = ref<FormApi>()
  const events: unknown[] = []
  const checks: Record<Field, Check[]> = { title: [], note: [] }
  const rules = (field: Field) => [
    { validator: (_: unknown, value: unknown) => new Promise<void>((resolve, reject) => checks[field].push({ value, answer: (error) => (error ? reject(error) : resolve()) })) },
  ]
  const submit = () => void document.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }))
  const w = mount(
    {
      components: { IForm, IFormItem, IInput },
      setup: () => ({
        model, form,
        titleRules: rules('title'),
        noteRules: rules('note'),
        onSubmit: () => onSubmit({ form: form.value!, model, submit }),
        log: (name: string, payload: unknown) => events.push([name, payload]),
      }),
      template: `<IForm ref="form" :model="model" @submit="onSubmit" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
        <IFormItem label="Title" name="title" :rules="titleRules"><IInput v-model="model.title" /></IFormItem>
        <IFormItem label="Note" name="note" :rules="noteRules"><IInput v-model="model.note" /></IFormItem>
      </IForm>`,
    },
    { attachTo: document.body },
  )
  wrappers.push(w)
  return {
    w, model, events, checks, submit,
    form: () => form.value!,
    /** What the items show: their state and their message. */
    shown: () => [...document.querySelectorAll('.i-form-item')].map((el) => [el.getAttribute('data-status'), el.querySelector('[data-part="help"]')?.textContent ?? '']),
    async answer(field: Field, index: number, error?: string) {
      checks[field][index]!.answer(error)
      await settle()
    },
  }
}

const CLEAN = [[null, ''], [null, '']]
const PASSED = [['success', ''], ['success', '']]
const BUSY = [['validating', ''], ['validating', '']]

describe('IForm: a reset while a submit waits', () => {
  it.each([undefined, 'Taken'])('ends the submit: no event, no error, nothing busy (late answer: %s)', async (error) => {
    const f = setup()
    f.model.title = 'sent'
    f.submit()
    await settle()
    expect(f.shown()).toEqual(BUSY)
    f.form().resetFields()
    await settle()
    expect(f.shown()).toEqual(CLEAN)
    await f.answer('title', 0, error)
    await f.answer('note', 0, error)
    expect(f.events).toEqual([])
    expect(f.shown()).toEqual(CLEAN)
    expect(f.model).toEqual(VALUES)
    expect(document.activeElement).toBe(document.body)
  })

  it('of one field ends the submit too, and the other fields do not stay busy', async () => {
    const f = setup()
    f.submit()
    await settle()
    f.form().resetFields(['title'])
    await settle()
    expect(f.shown()).toEqual(CLEAN)
    await f.answer('title', 0, 'Taken')
    await f.answer('note', 0, 'Taken')
    expect(f.events).toEqual([])
    expect(f.shown()).toEqual(CLEAN)
  })

  it('that names no field of the form leaves the submit alone', async () => {
    const f = setup()
    f.submit()
    f.form().resetFields([])
    await f.answer('title', 0)
    await f.answer('note', 0)
    expect(f.events).toEqual([['finish', VALUES]])
    expect(f.shown()).toEqual(PASSED)
  })

  it('in the submit handler: the submit ends before it checks anything', async () => {
    const f = setup(({ form }) => form.resetFields())
    f.submit()
    await settle()
    expect([f.checks.title.length, f.checks.note.length]).toEqual([0, 0])
    expect(f.events).toEqual([])
    expect(f.shown()).toEqual(CLEAN)
  })

  it('does not end the submit that comes after it', async () => {
    const f = setup()
    f.submit()
    f.form().resetFields()
    f.model.title = 'second'
    f.submit()
    await f.answer('title', 0, 'Taken')
    await f.answer('note', 0, 'Taken')
    expect(f.events).toEqual([])
    expect(f.shown()).toEqual(BUSY)
    await f.answer('title', 1)
    await f.answer('note', 1)
    expect(f.events).toEqual([['finish', { ...VALUES, title: 'second' }]])
    expect(f.shown()).toEqual(PASSED)
  })

  it('a validate() after the reset answers its caller, and emits nothing for the submit that ended', async () => {
    const f = setup()
    f.submit()
    f.form().resetFields()
    const call = f.form().validate()
    await f.answer('title', 1)
    await f.answer('note', 1)
    await expect(call).resolves.toEqual(VALUES)
    expect(f.events).toEqual([])
  })
})

describe('IForm: an unmount while a submit waits', () => {
  it.each([undefined, 'Taken'])('no event, and nothing is written to the items that are gone (late answer: %s)', async (error) => {
    const f = setup()
    f.submit()
    await settle()
    const items = f.w.findAllComponents(IFormItem).map((item) => item.vm as unknown as { state?: string; errors: string[] })
    expect(items.map((item) => item.state)).toEqual(['validating', 'validating'])
    f.w.unmount()
    await f.answer('title', 0, error)
    await f.answer('note', 0, error)
    expect(f.events).toEqual([])
    expect(items.map((item) => [item.state, item.errors])).toEqual([[undefined, []], [undefined, []]])
  })
})

describe('IForm: a submit while the older one waits', () => {
  it('the answers of the older one, after those of the newer one, change nothing', async () => {
    const f = setup()
    f.submit()
    f.model.title = 'second'
    f.submit()
    await f.answer('title', 1)
    await f.answer('note', 1)
    expect(f.events).toEqual([['finish', { ...VALUES, title: 'second' }]])
    await f.answer('title', 0, 'Taken')
    await f.answer('note', 0, 'Taken')
    expect(f.events).toHaveLength(1)
    expect(f.shown()).toEqual(PASSED)
  })

  it('one that the submit handler starts is the newer one: it answers once, with what the handler wrote last', async () => {
    let nested = false
    const f = setup(({ model, submit }) => {
      if (nested) return
      nested = true
      model.title = 'inner'
      submit()
      model.title = 'outer, later'
    })
    f.submit()
    await settle()
    expect(f.checks.title.map((check) => check.value)).toEqual(['inner'])
    await f.answer('title', 0)
    await f.answer('note', 0)
    expect(f.events).toEqual([])
    await f.answer('title', 1)
    await f.answer('note', 1)
    expect(f.events).toEqual([['finish', { ...VALUES, title: 'outer, later' }]])
  })
})

describe('IForm: a submit whose checks are slow', () => {
  it('a validator that never answers: no event and the field stays busy, until a reset ends it', async () => {
    const f = setup()
    f.submit()
    await f.answer('note', 0)
    expect(f.events).toEqual([])
    expect(f.shown()).toEqual([['validating', ''], ['success', '']])
    f.form().resetFields()
    await nextTick()
    expect(f.shown()).toEqual(CLEAN)
    expect(f.events).toEqual([])
  })

  it('validations that come faster than they are answered: one event, from the newest, whatever answers last', async () => {
    const f = setup()
    f.submit()
    for (let i = 1; i <= 20; i++) {
      f.model.title = `v${i}`
      f.form().validate(i % 2 ? ['title'] : undefined).catch(() => {})
    }
    expect(f.checks.title).toHaveLength(21)
    // The title is new each time, so the note is checked again each time too, also when only the title is named.
    expect(f.checks.note).toHaveLength(21)
    await f.answer('title', 20)
    await f.answer('note', 20)
    expect(f.events).toEqual([['finish', { title: 'v20', note: 'b' }]])
    for (const field of ['title', 'note'] as const) for (const check of f.checks[field].slice(0, -1)) check.answer('Old')
    await settle()
    expect(f.events).toHaveLength(1)
    expect(f.shown()).toEqual(PASSED)
  })

  it.each([
    ['passes', undefined, ['finish', { ...VALUES, title: 'changed' }]],
    ['is refused', 'Taken', refused({ ...VALUES, title: 'changed' }, ['title', 'Taken'])],
  ])('a value changed after the check started, and the new one %s: no event for the old one, whatever its check said', async (_, error, event) => {
    const f = setup()
    f.submit()
    f.model.title = 'changed'
    await f.answer('title', 0, error ? undefined : 'Old')
    await f.answer('note', 0)
    expect(f.checks.title.map((check) => check.value)).toEqual(['a', 'changed'])
    expect(f.events).toEqual([])
    expect(f.shown()).toEqual(BUSY)
    await f.answer('title', 1, error)
    await f.answer('note', 1)
    expect(f.events).toEqual([event])
    expect(f.shown()).toEqual([error ? ['error', error] : ['success', ''], ['success', '']])
  })
})

describe('IForm: a list that is changed in place while a submit waits', () => {
  it('every rule of one round sees the same list; the submit then checks the changed one', async () => {
    const model = reactive({ tags: ['a'] })
    const seen: unknown[] = []
    const events: unknown[] = []
    let answer = () => {}
    const rules = [
      { validator: () => new Promise<void>((resolve) => (answer = resolve)) },
      { validator: (_: unknown, value: string[]) => (seen.push([...value]), value.length < 2 || new Error('Too many')) },
    ]
    wrappers.push(
      mount(
        {
          components: { IForm, IFormItem },
          setup: () => ({ model, rules, log: (name: string, payload: unknown) => events.push([name, payload]) }),
          template: `<IForm :model="model" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
            <IFormItem label="Tags" name="tags" :rules="rules" validate-first><span /></IFormItem>
          </IForm>`,
        },
        { attachTo: document.body },
      ),
    )
    document.querySelector('form')!.requestSubmit()
    await settle()
    model.tags.push('b')
    answer()
    await settle()
    expect(seen).toEqual([['a']])
    expect(events).toEqual([])
    answer()
    await settle()
    expect(seen).toEqual([['a'], ['a', 'b']])
    expect(events).toEqual([['finishFailed', { values: { tags: ['a', 'b'] }, errorFields: [{ name: ['tags'], errors: ['Too many'], warnings: [] }], outOfDate: false }]])
    expect(document.querySelector('.i-form-item')!.getAttribute('data-status')).toBe('error')
  })
})

describe('IForm: what a validator receives', () => {
  function tags() {
    const model = reactive({ tags: ['a', ''] })
    const form = ref<FormApi>()
    const same: boolean[] = []
    const events: unknown[] = []
    // Removes the empty tags from the list it gets.
    const rules = { validator: (_: unknown, value: string[]) => (same.push(value === model.tags), value.splice(0, value.length, ...value.filter(Boolean)), true) }
    wrappers.push(
      mount(
        {
          components: { IForm, IFormItem },
          setup: () => ({ model, form, rules, log: (payload: unknown) => events.push(payload) }),
          template: '<IForm ref="form" :model="model" @finish="log"><IFormItem label="Tags" name="tags" :rules="rules"><span /></IFormItem></IForm>',
        },
        { attachTo: document.body },
      ),
    )
    return { model, form: () => form.value!, same, events }
  }

  it('validate() without a submit: the list of the model itself, as before submits had generations', async () => {
    const f = tags()
    await expect(f.form().validate()).resolves.toEqual({ tags: ['a'] })
    expect(f.same).toEqual([true])
    expect(f.model.tags).toEqual(['a'])
  })

  it('a submit: a copy; finish hands over the value of the model, which all rules judged', async () => {
    const f = tags()
    document.querySelector('form')!.requestSubmit()
    await settle()
    expect(f.same).toEqual([false])
    expect(f.model.tags).toEqual(['a', ''])
    expect(f.events).toEqual([{ tags: ['a', ''] }])
  })
})

describe('IForm: a check of one field, started by a blur', () => {
  it.each(['a submit', 'validate()'])('during %s runs every rule of the field, so it does not hide what the other rules find', async (what) => {
    const checks: Array<(error: string) => void> = []
    const model = reactive({ title: 'a' })
    const form = ref<FormApi>()
    // The blur alone would run only the first rule, which passes.
    const rules = [
      { trigger: 'blur', validator: () => true },
      { trigger: 'change', validator: () => new Promise<void>((_, reject) => checks.push(reject)) },
    ]
    const w = mount(
      {
        components: { IForm, IFormItem, IInput },
        setup: () => ({ model, form, rules }),
        template: '<IForm ref="form" :model="model"><IFormItem label="Title" name="title" :rules="rules"><IInput v-model="model.title" /></IFormItem></IForm>',
      },
      { attachTo: document.body },
    )
    wrappers.push(w)
    if (what === 'a submit') document.querySelector('form')!.requestSubmit()
    else form.value!.validate().catch(() => {})
    await settle()
    await w.find('input').trigger('blur')
    await settle()
    expect(checks).toHaveLength(2)
    for (const refuse of checks) refuse('Taken')
    await settle()
    expect(document.querySelector('.i-form-item')!.getAttribute('data-status')).toBe('error')
    expect(document.querySelector('[data-part="help"]')!.textContent).toBe('Taken')
  })

  it.each([undefined, 'Taken'])('that waits when the form is removed, without a submit: nothing is written to the item that is gone (late answer: %s)', async (error) => {
    const f = setup()
    await f.w.find('input').trigger('blur')
    const item = f.w.findComponent(IFormItem).vm as unknown as { state?: string; errors: string[] }
    expect(item.state).toBe('validating')
    f.w.unmount()
    expect(item.state).toBeUndefined()
    await f.answer('title', 0, error)
    expect([item.state, item.errors]).toEqual([undefined, []])
  })
})
