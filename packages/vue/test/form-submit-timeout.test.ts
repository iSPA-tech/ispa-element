import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive, ref } from 'vue'
import { IForm, IFormItem, IInput } from '../src/index.ts'

// `submitTimeout`, an internal prop that is not public API: the longest a submit waits, measured from the submit. Without it there is no limit.

type Field = 'title' | 'note'
type FormApi = { validate(names?: string[]): Promise<unknown>; resetFields(names?: string[]): void }

const VALUES = { title: 'a', note: 'b' }
const timedOut = (values: object, ...fields: Array<[Field, string]>) =>
  ['finishFailed', { values, errorFields: fields.map(([name, error]) => ({ name: [name], errors: [error], warnings: [] })), outOfDate: false, reason: 'timeout' }]

const wrappers: Array<{ unmount(): void }> = []
beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
  vi.useRealTimers()
})
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms)

function setup(submitTimeout?: number, errorSummary = false) {
  const model = reactive({ ...VALUES })
  const form = ref<FormApi>()
  const events: unknown[] = []
  const checks: Record<Field, Array<(error?: string) => void>> = { title: [], note: [] }
  /** What the next check of a field does before it waits for its answer. */
  const first: Partial<Record<Field, () => void>> = {}
  const rules = (field: Field) => [
    {
      validator: () => {
        const act = first[field]
        delete first[field]
        act?.()
        return new Promise<void>((resolve, reject) => checks[field].push((error) => (error ? reject(error) : resolve())))
      },
    },
  ]
  const w = mount(
    {
      components: { IForm, IFormItem, IInput },
      setup: () => ({
        model, form, submitTimeout, errorSummary,
        titleRules: rules('title'),
        noteRules: rules('note'),
        log: (name: string, payload: unknown) => events.push([name, payload]),
      }),
      template: `<IForm ref="form" :model="model" :submit-timeout="submitTimeout" :error-summary="errorSummary" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
        <IFormItem label="Title" name="title" :rules="titleRules"><IInput v-model="model.title" /></IFormItem>
        <IFormItem label="Note" name="note" :rules="noteRules"><IInput v-model="model.note" /></IFormItem>
      </IForm>`,
    },
    { attachTo: document.body },
  )
  wrappers.push(w)
  return {
    w, model, events, checks, first,
    form: () => form.value!,
    submit: () => void document.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true })),
    shown: () => [...document.querySelectorAll('.i-form-item')].map((el) => [el.getAttribute('data-status'), el.querySelector('[data-part="help"]')?.textContent ?? '']),
    async answer(field: Field, index: number, error?: string) {
      checks[field][index]!(error)
      await pass(0)
    },
  }
}

describe('IForm: submitTimeout', () => {
  it('a check that never answers: one finishFailed with the reason, and nothing stays busy; the late answer changes nothing', async () => {
    const f = setup(1000)
    f.submit()
    await f.answer('note', 0)
    await pass(999)
    expect(f.events).toEqual([])
    expect(f.shown()).toEqual([['validating', ''], ['success', '']])
    await pass(1)
    expect(f.events).toEqual([timedOut(VALUES)])
    expect(f.shown()).toEqual([[null, ''], ['success', '']])
    expect(document.activeElement, 'no field is in error').toBe(document.body)
    await f.answer('title', 0, 'Taken')
    await pass(5000)
    expect(f.events).toHaveLength(1)
    expect(f.shown()).toEqual([[null, ''], ['success', '']])
  })

  it('names the fields that were refused before the time was up, and focuses the first', async () => {
    const f = setup(1000)
    f.submit()
    await f.answer('note', 0, 'Bad note')
    await pass(1000)
    expect(f.events).toEqual([timedOut(VALUES, ['note', 'Bad note'])])
    expect(f.shown()).toEqual([[null, ''], ['error', 'Bad note']])
    expect(document.activeElement?.id).toBe('form_item_note')
  })

  it('with nothing refused, the error summary does not wait for a later error', async () => {
    const f = setup(1000, true)
    f.submit()
    await pass(1000)
    void f.form().validate().catch(() => {})
    await f.answer('title', 1, 'Taken')
    expect(f.events).toHaveLength(1)
    expect(document.querySelector('[data-part="summary"]')).toBeNull()
  })

  it('is measured over the whole submit: later validations do not move the end', async () => {
    const f = setup(1000)
    f.submit()
    for (let i = 0; i < 9; i++) {
      await pass(100)
      f.model.title = `v${i}`
      f.form().validate().catch(() => {})
    }
    await pass(99)
    expect(f.events).toEqual([])
    await pass(1)
    expect(f.events).toEqual([timedOut({ title: 'v8', note: 'b' })])
    expect(f.shown()).toEqual([[null, ''], [null, '']])
  })

  it('leaves the validate() of the page alone: it has no limit and rejects or resolves as before', async () => {
    const f = setup(1000)
    f.submit()
    const call = f.form().validate()
    await pass(3000)
    expect(f.events).toHaveLength(1)
    await f.answer('title', 1)
    await f.answer('note', 1)
    await expect(call).resolves.toEqual(VALUES)
    expect(f.events).toHaveLength(1)
  })

  it.each([
    ['an answer in time', undefined, ['finish', VALUES]],
    ['a refusal in time, which has no reason', 'Taken', ['finishFailed', { values: VALUES, errorFields: [{ name: ['title'], errors: ['Taken'], warnings: [] }], outOfDate: false }]],
  ])('%s: one event, and none when the time is up', async (_, error, event) => {
    const f = setup(1000)
    f.submit()
    await pass(500)
    await f.answer('title', 0, error)
    await f.answer('note', 0)
    await pass(5000)
    expect(f.events).toStrictEqual([event])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('a newer submit has its own time', async () => {
    const f = setup(1000)
    f.submit()
    await pass(900)
    f.model.title = 'second'
    f.submit()
    await pass(999)
    expect(f.events).toEqual([])
    await pass(1)
    expect(f.events).toEqual([timedOut({ ...VALUES, title: 'second' })])
  })

  it.each(['reset', 'unmount'])('a %s stops the clock: no event', async (how) => {
    const f = setup(1000)
    f.submit()
    await pass(500)
    if (how === 'reset') f.form().resetFields()
    else f.w.unmount()
    await pass(0)
    expect(vi.getTimerCount()).toBe(0)
    await pass(5000)
    expect(f.events).toEqual([])
  })

  it('a validator that resets the form at once: that submit leaves no clock behind, checks nothing more, and the next one has its whole time', async () => {
    const f = setup(1000)
    f.first.title = () => f.form().resetFields()
    f.submit()
    await pass(0)
    expect(vi.getTimerCount(), 'the submit has ended').toBe(0)
    expect(f.checks.note, 'the field after it is not checked for a submit that has ended').toHaveLength(0)
    expect(f.shown()).toEqual([[null, ''], [null, '']])
    await pass(600)
    f.submit()
    await pass(999)
    expect(f.events).toEqual([])
    await pass(1)
    expect(f.events).toEqual([timedOut(VALUES)])
  })

  it('a validator that submits again at once: one clock, that of the newer submit', async () => {
    const f = setup(1000)
    f.first.title = f.submit
    f.submit()
    expect(vi.getTimerCount()).toBe(1)
    // The check of the newer submit waits first; the one of the older submit started it and answers late.
    await f.answer('title', 0)
    await f.answer('note', 0)
    await f.answer('title', 1, 'Old')
    expect(f.events).toEqual([['finish', VALUES]])
    expect(f.shown()).toEqual([['success', ''], ['success', '']])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('a submit after the time was up is answered as usual', async () => {
    const f = setup(1000)
    f.submit()
    await pass(1000)
    f.submit()
    await f.answer('title', 0, 'Old')
    await f.answer('title', 1)
    await f.answer('note', 1)
    expect(f.events).toEqual([timedOut(VALUES), ['finish', VALUES]])
    expect(f.shown()).toEqual([['success', ''], ['success', '']])
  })

  it.each([undefined, 0, -1, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 31])('%s is no limit', async (value) => {
    const f = setup(value)
    f.submit()
    await pass(3_600_000)
    expect(f.events).toEqual([])
    await f.answer('title', 0)
    await f.answer('note', 0)
    expect(f.events).toEqual([['finish', VALUES]])
  })
})
