import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive, ref } from 'vue'
import { IForm, IFormItem } from '../src/index.ts'

// The owner's rule of 2026-12-28: `finish` and `finishFailed` have values that all rules judged together. When a value differs from the one
// that was checked by the time every check has answered, whoever wrote it, the submit checks all its fields again.

type Values = Record<string, any>
type FormApi = { validate(names?: string[]): Promise<Values>; resetFields(names?: string[]): void }
type Tools = { model: Values; form: () => FormApi; submit: () => void }
type Validator = (value: any) => unknown

const wrappers: Array<{ unmount(): void }> = []
// The time of the rules and of the form goes on only when a test says so: the order of what a test does and what a rule answers never depends
// on how busy the machine is. The event loop itself stays real.
beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] }))
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
  vi.useRealTimers()
})
/** For a rule: it answers when the clock has come so far. */
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
/** For a test: the clock goes on, and everything that follows from it runs. */
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms)
/** Lets everything run that waits for no clock. */
const settle = async () => {
  for (let i = 0; i < 3; i++) await flushPromises()
}

function setup(initial: Values, validators: (tools: Tools) => Record<string, Validator>, options: { onSubmit?: (model: Values) => unknown; timeout?: number } = {}) {
  const model = reactive<Values>(initial)
  const form = ref<FormApi>()
  const events: Array<[string, any]> = []
  const causes: string[] = []
  const runs: Record<string, number> = {}
  const submit = () => void document.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }))
  const own = validators({ model, form: () => form.value!, submit })
  const fields = Object.keys(initial).map((name) => {
    runs[name] = 0
    return { name, rules: own[name] && [{ validator: (_: unknown, value: unknown) => (runs[name]!++, own[name]!(value)) }] }
  })
  wrappers.push(
    mount(
      {
        components: { IForm, IFormItem },
        setup: () => ({
          model, form, fields, timeout: options.timeout,
          sent: () => void options.onSubmit?.(model),
          ended: ({ cause }: { cause: string }) => causes.push(cause),
          log: (name: string, payload: unknown) => events.push([name, payload]),
        }),
        template: `<IForm ref="form" :model="model" :submit-timeout="timeout" :submit-ended="ended" @submit="sent" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
          <IFormItem v-for="field in fields" :key="field.name" :label="field.name" :name="field.name" :rules="field.rules"><span /></IFormItem>
        </IForm>`,
      },
      { attachTo: document.body },
    ),
  )
  return {
    model, events, causes, runs, submit,
    form: () => form.value!,
    shown: () => [...document.querySelectorAll('.i-form-item')].map((el) => [el.getAttribute('data-status'), el.querySelector('[data-part="help"]')?.textContent ?? '']),
    /** The clock goes on until the submit is answered, but not further than 5 seconds: the form has to be ready by then. */
    async answered() {
      const end = Date.now() + 5000
      await settle()
      while (!events.length && Date.now() < end && vi.getTimerCount()) {
        await vi.advanceTimersToNextTimerAsync()
        await settle()
      }
    },
  }
}

describe('IForm: a value that differs from the checked one when every check has answered', () => {
  /** The rule of `confirm` compares after a wait, so it reads what `password` is then. */
  const compares = (model: Values): Validator => async (value) => {
    await sleep(20)
    if (value !== model.password) throw new Error('Differs')
  }

  it('typed while the rule of another field waits: no finish with a pair that never was', async () => {
    const f = setup({ password: 'old', confirm: 'new' }, ({ model }) => ({ password: () => true, confirm: compares(model) }))
    f.submit()
    await pass(5)
    f.model.password = 'new'
    await f.answered()
    expect(f.events).toEqual([['finish', { password: 'new', confirm: 'new' }]])
    expect(f.runs).toEqual({ password: 2, confirm: 2 })
  })

  it('written by a third rule long before that rule answers: the same', async () => {
    const f = setup({ password: 'old', confirm: 'new', kind: 1 }, ({ model }) => ({
      password: () => true,
      confirm: compares(model),
      kind: async () => {
        await sleep(5)
        model.password = 'new'
        await sleep(5)
      },
    }))
    f.submit()
    await f.answered()
    expect(f.events).toEqual([['finish', { password: 'new', confirm: 'new', kind: 1 }]])
  })

  it('no refusal of a pair that never was: finishFailed has the pair that the rule judged', async () => {
    const f = setup({ password: 'x', confirm: 'x' }, ({ model }) => ({ password: () => true, confirm: compares(model) }))
    f.submit()
    await pass(5)
    f.model.password = 'xy'
    await f.answered()
    expect(f.events).toEqual([['finishFailed', { values: { password: 'xy', confirm: 'x' }, errorFields: [{ name: ['confirm'], errors: ['Differs'], warnings: [] }], outOfDate: false }]])
  })

  it('a refusal that the person corrects while another check waits: finish', async () => {
    const f = setup({ title: '', slow: 1 }, () => ({ title: (value) => !!value || new Error('Needed'), slow: () => sleep(20) }))
    f.submit()
    await pass(5)
    f.model.title = 'typed'
    await f.answered()
    expect(f.events).toEqual([['finish', { title: 'typed', slow: 1 }]])
    expect(f.shown()).toEqual([['success', ''], ['success', '']])
  })

  it('a rule that corrects its own field after an await: finish has the corrected value, and the rule has seen it', async () => {
    const seen: string[] = []
    const f = setup({ a: ' x ' }, ({ model }) => ({ a: async (value) => (seen.push(value), await null, void (model.a = value.trim())) }))
    f.submit()
    await f.answered()
    expect(f.events).toEqual([['finish', { a: 'x' }]])
    expect(seen).toEqual([' x ', 'x'])
  })

  it('a rule that writes a new list with the same content each time ends', async () => {
    const f = setup({ tags: ['a', ''] }, ({ model }) => ({ tags: async (value) => (await null, void (model.tags = value.filter(Boolean))) }))
    f.submit()
    await f.answered()
    expect(f.events).toEqual([['finish', { tags: ['a'] }]])
    expect(f.runs.tags).toBe(2)
  })

  it('an async submit handler that completes the model while a rule checks: finish has what it wrote', async () => {
    const f = setup({ title: 'a', slug: '' }, () => ({ title: () => sleep(20) }), { onSubmit: async (model) => (await sleep(5), (model.slug = 'made')) })
    f.submit()
    await f.answered()
    expect(f.events).toEqual([['finish', { title: 'a', slug: 'made' }]])
  })

  it('a new value during every round: finishFailed as out of date, once, with the internal cause', async () => {
    const f = setup({ count: 0, slow: 1 }, ({ model }) => ({ slow: async () => (await null, void model.count++) }))
    f.submit()
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [], outOfDate: true }]])
    expect(f.causes).toEqual(['validation_limit'])
    // The first round and the 10 that new values may cause.
    expect(f.runs.slow).toBe(11)
  })

  it('the time of the submit runs out after a value changed: the refusals so far are marked as out of date', async () => {
    const f = setup({ title: '', slow: 1 }, () => ({ title: (value) => !!value || new Error('Needed'), slow: () => new Promise(() => {}) }), { timeout: 400 })
    f.submit()
    await settle()
    f.model.title = 'typed'
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { values: { title: '', slow: 1 }, outOfDate: true, reason: 'timeout' }]])
  })
})

describe('IForm: what a submit reads of the model', () => {
  /** Rows that count how often each of them is read as a whole, which a copy and a comparison do. */
  function rows(count: number, reads: { n: number }) {
    return Array.from({ length: count }, (_, id) => ({ get id() { return reads.n++, id }, name: 'row' }))
  }

  it('1000 writes in place to a list of 1000 rows while a submit waits read no row at all, as without a submit', async () => {
    const reads = { n: 0 }
    const f = setup({ rows: rows(1000, reads), slow: 1 }, () => ({ rows: () => true, slow: () => sleep(20) }))
    f.submit()
    await settle()
    reads.n = 0
    f.model.rows.forEach((row: Values) => (row.name = 'new'))
    expect(reads.n).toBe(0)
    await f.answered()
    expect(f.events.map(([name]) => name)).toEqual(['finish'])
    expect(f.events[0]![1].rows[999].name).toBe('new')
    // The comparison, the second round and the values of `finish`: a fixed number for each row, whatever was written.
    expect(reads.n / 1000).toBeLessThanOrEqual(8)
  })

  it.each([10, 60])('%s lists of which every second rule validates its neighbour: a fixed number of reads for each list', async (count) => {
    const reads = { n: 0 }
    const names = Array.from({ length: count }, (_, i) => `f${i}`)
    const f = setup(Object.fromEntries(names.map((name) => [name, rows(5, reads)])), ({ form }) =>
      Object.fromEntries(names.map((name, i) => [name, async () => (await null, void (i % 2 === 0 && form().validate([names[i + 1]!]).catch(() => {})))])))
    reads.n = 0
    f.submit()
    await f.answered()
    expect(f.events.map(([name]) => name)).toEqual(['finish'])
    expect(reads.n / 5 / count).toBeLessThanOrEqual(8)
  })

  it('the calls that are refused after a cycle was stopped copy no values', async () => {
    const reads = { n: 0 }
    let last: Values = {}
    const f = setup({ list: rows(5, reads), b: 1, c: 1 }, ({ form }) => {
      const all = async () => (await sleep(1), void form().validate().catch((info) => (last = info)))
      return { list: all, b: all, c: all }
    })
    f.submit()
    for (let i = 0; i < 2000 && !f.events.length; i++) await vi.advanceTimersToNextTimerAsync()
    const atEvent = reads.n
    const calls = f.runs.b!
    await pass(50)
    expect(calls).toBeGreaterThan(50)
    expect(reads.n).toBe(atEvent)
    // Who looks at the values of a refused call still gets them.
    expect(last).toMatchObject({ values: { b: 1, c: 1 }, errorFields: [], outOfDate: true })
    expect(last.values.list).toHaveLength(5)
  })
})

describe('IForm: protections of a submit that ends or is replaced', () => {
  it('a rule that submits again in the middle of a validate(): the fields after it are checked for its caller too', async () => {
    let again = false
    const f = setup({ a: 1, b: 1, slow: 1 }, ({ submit }) => ({
      a: (value) => {
        if (value === 2 && !again) {
          again = true
          submit()
        }
        return true
      },
      b: (value) => value === 1 || new Error('Bad'),
      slow: () => sleep(20),
    }))
    f.submit()
    await settle()
    Object.assign(f.model, { a: 2, b: 2 })
    await expect(f.form().validate(['a', 'b'])).rejects.toMatchObject({ errorFields: [{ name: ['b'], errors: ['Bad'] }] })
  })

  it('a reset of one field ends the submit, and leaves the later check of a field that had answered alone', async () => {
    const answers: Array<(error?: string) => void> = []
    const f = setup({ title: 1, note: 1 }, () => ({
      title: () => new Promise<void>((resolve, reject) => answers.push((error) => (error ? reject(new Error(error)) : resolve()))),
      note: () => new Promise(() => {}),
    }))
    f.submit()
    answers[0]!()
    await settle()
    // The check of a blur: it does not belong to the submit.
    const item = wrappers[0] as unknown as { findAllComponents(c: unknown): Array<{ vm: { validate(trigger?: string): unknown } }> }
    void item.findAllComponents(IFormItem)[0]!.vm.validate()
    f.form().resetFields(['note'])
    answers[1]!('Taken')
    await settle()
    expect(f.shown()).toEqual([['error', 'Taken'], [null, '']])
  })

  it('a rule that still runs when the time is up cannot change the values that were handed over', async () => {
    let change = () => {}
    const f = setup({ tags: ['a'] }, () => ({ tags: (value) => ((change = () => value.push('late')), new Promise(() => {})) }), { timeout: 10 })
    f.submit()
    await f.answered()
    change()
    expect(f.events).toMatchObject([['finishFailed', { values: { tags: ['a'] }, reason: 'timeout' }]])
  })
})
