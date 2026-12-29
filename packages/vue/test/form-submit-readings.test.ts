import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { markRaw, reactive, ref, shallowRef } from 'vue'
import { IForm, IFormItem } from '../src/index.ts'

// The sequences of the second independent review (GOAL-v3.6-VALIDATION-REVIEW.md). `finish` never has a combination of values that was not
// judged as a whole: a value that a rule could read while it differed makes the submit check everything again, also when it came back.

type Values = Record<string, any>
type FormApi = { validate(names?: string[]): Promise<Values>; resetFields(names?: string[]): void }
type Tools = { model: Values; form: () => FormApi }
type Validator = (value: any) => unknown
type Field = { name: string | (string | number)[]; required?: boolean; rules?: unknown[] }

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

/** A form with one field for each value but those of `loose`, which only the model has. */
function setup(initial: Values, validators: (tools: Tools) => Record<string, Validator | Validator[] | undefined>, options: { loose?: string[]; plain?: boolean; summary?: boolean; timeout?: number } = {}) {
  const model: Values = options.plain ? initial : reactive<Values>(initial)
  const form = ref<FormApi>()
  const events: Array<[string, any]> = []
  const causes: string[] = []
  const runs: Record<string, number> = {}
  const own = validators({ model, form: () => form.value! })
  const field = (name: string): Field => {
    runs[name] = 0
    const rules = own[name] && ([] as Validator[]).concat(own[name]!).map((validator, i) => ({ validator: (_: unknown, value: unknown) => (i === 0 && runs[name]!++, validator(value)) }))
    return { name, rules }
  }
  const fields = shallowRef<Field[]>(Object.keys(initial).filter((name) => !options.loose?.includes(name)).map(field))
  wrappers.push(
    mount(
      {
        components: { IForm, IFormItem },
        setup: () => ({
          model, form, fields, summary: options.summary, timeout: options.timeout,
          ended: ({ cause }: { cause: string }) => causes.push(cause),
          log: (name: string, payload: unknown) => events.push([name, payload]),
        }),
        template: `<IForm ref="form" :model="model" :error-summary="summary" :submit-timeout="timeout" :submit-ended="ended" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
          <IFormItem v-for="(field, i) in fields" :key="i" :label="String(field.name)" :name="field.name" :required="field.required" :rules="field.rules"><span /></IFormItem>
        </IForm>`,
      },
      { attachTo: document.body },
    ),
  )
  return {
    model, events, causes, runs, fields,
    form: () => form.value!,
    submit: () => void document.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true })),
    /** The clock goes on until so many submits are answered, but not further than this: the form has to be ready by then. */
    async answered(count = 1, ms = 5000) {
      const end = Date.now() + ms
      await settle()
      while (events.length < count && Date.now() < end && vi.getTimerCount()) {
        await vi.advanceTimersToNextTimerAsync()
        await settle()
      }
    },
  }
}
const refused = (values: Values, name: string, error: string) => ['finishFailed', { values, errorFields: [{ name: [name], errors: [error], warnings: [] }], outOfDate: false }]
/** The rule of `confirm`: after 20 ms it compares with what `password` is then. */
const compares = (model: Values): Validator => async (value) => {
  await sleep(20)
  if (value !== model.password) throw new Error('Differs')
}

describe('IForm: a value that changes during a check and comes back', () => {
  it('while another check waits: no finish with the pair that the rules refuse', async () => {
    const f = setup({ password: 'old', confirm: 'new', slow: 1 }, ({ model }) => ({ password: () => true, confirm: compares(model), slow: () => sleep(60) }))
    f.submit()
    await pass(5)
    f.model.password = 'new'
    await pass(35)
    f.model.password = 'old'
    await f.answered()
    expect(f.events).toEqual([refused({ password: 'old', confirm: 'new', slow: 1 }, 'confirm', 'Differs')])
  })

  it('the same, and the page validates the slow field after it came back', async () => {
    const f = setup({ password: 'old', confirm: 'new', slow: 1 }, ({ model }) => ({ password: () => true, confirm: compares(model), slow: () => sleep(60) }))
    f.submit()
    await pass(5)
    f.model.password = 'new'
    await pass(35)
    f.model.password = 'old'
    f.form().validate(['slow']).catch(() => {})
    await f.answered()
    expect(f.events).toEqual([refused({ password: 'old', confirm: 'new', slow: 1 }, 'confirm', 'Differs')])
  })

  it('a matching pair is not refused for what it was in between', async () => {
    const f = setup({ password: 'x', confirm: 'x', slow: 1 }, ({ model }) => ({ password: () => true, confirm: compares(model), slow: () => sleep(60) }))
    f.submit()
    await pass(5)
    f.model.password = 'xy'
    await pass(35)
    f.model.password = 'x'
    await f.answered()
    expect(f.events).toEqual([['finish', { password: 'x', confirm: 'x', slow: 1 }]])
  })

  it('a row that is removed in place and put back', async () => {
    const f = setup({ rows: ['a', 'b'], total: 1, slow: 1 }, ({ model }) => ({
      rows: () => true,
      total: async (value) => {
        await sleep(20)
        if (value !== model.rows.length) throw new Error('Wrong')
      },
      slow: () => sleep(60),
    }))
    f.submit()
    await pass(5)
    f.model.rows.pop()
    await pass(35)
    f.model.rows.push('b')
    await f.answered()
    expect(f.events).toEqual([refused({ rows: ['a', 'b'], total: 1, slow: 1 }, 'total', 'Wrong')])
  })

  it('a rule that writes a state for the time of its check only once: the refusal of the state in between does not count', async () => {
    let first = true
    const f = setup({ a: 1, status: 'ready' }, ({ model }) => ({
      a: async () => {
        if (!first) return
        first = false
        model.status = 'checking'
        await sleep(30)
        model.status = 'ready'
      },
      status: async () => {
        await sleep(10)
        if (model.status !== 'ready') throw new Error('Busy')
      },
    }))
    f.submit()
    await f.answered()
    expect(f.events).toEqual([['finish', { a: 1, status: 'ready' }]])
  })

  it('across a single await', async () => {
    const f = setup({ password: 'old', confirm: 'new', swap: 1, slow: 1 }, ({ model }) => ({
      confirm: async (value) => {
        await null
        await null
        if (value !== model.password) throw new Error('Differs')
      },
      swap: async () => {
        if (f.runs.swap! > 1) return
        model.password = 'new'
        for (let i = 0; i < 5; i++) await null
        model.password = 'old'
      },
      slow: () => sleep(20),
    }))
    f.submit()
    await f.answered()
    expect(f.events).toEqual([refused({ password: 'old', confirm: 'new', swap: 1, slow: 1 }, 'confirm', 'Differs')])
  })

  it.each(['three fields', 'three rules of one field'])('%s at once: the first writes, the second reads, the third puts back', async (where) => {
    const f = setup({ password: 'old', a: 1, b: 1, c: 1 }, ({ model }) => {
      const once = (act: () => void): Validator => () => (f.runs.a! < 2 && act(), true)
      const steps = [once(() => (model.password = 'new')), () => model.password === 'new' || new Error('Differs'), once(() => (model.password = 'old'))] as const
      return where === 'three fields' ? { a: steps[0], b: steps[1], c: steps[2] } : { a: [...steps] }
    })
    f.submit()
    await f.answered()
    expect(f.events).toEqual([refused({ password: 'old', a: 1, b: 1, c: 1 }, where === 'three fields' ? 'b' : 'a', 'Differs')])
  })

  it('the page writes, validates and puts back at once: the rule read the value in between', async () => {
    const f = setup({ password: 'old', confirm: 'new', slow: 1 }, ({ model }) => ({ confirm: (value) => value === model.password || new Error('Differs'), slow: () => sleep(20) }))
    f.submit()
    f.model.password = 'new'
    f.form().validate(['confirm']).catch(() => {})
    f.model.password = 'old'
    await f.answered()
    expect(f.events).toEqual([refused({ password: 'old', confirm: 'new', slow: 1 }, 'confirm', 'Differs')])
  })

  it.each(['at once', 'after an await'])('a rule that writes and puts back before any other code runs, %s, is no change', async (when) => {
    const f = setup({ a: 1, status: 'ready' }, ({ model }) => ({
      a: async () => {
        if (when === 'after an await') await sleep(1)
        model.status = 'checking'
        model.status = 'ready'
      },
      status: () => true,
    }))
    f.submit()
    await f.answered()
    expect(f.events).toEqual([['finish', { a: 1, status: 'ready' }]])
    expect(f.runs).toEqual({ a: 1, status: 1 })
  })

  it('a rule that writes a state for the time of its check in every round: the submit ends, as out of date', async () => {
    const f = setup({ a: 1, status: 'ready' }, ({ model }) => ({
      a: async () => {
        model.status = 'checking'
        await null
        model.status = 'ready'
      },
    }))
    f.submit()
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [], outOfDate: true }]])
    expect(f.causes).toEqual(['validation_limit'])
  }, 10_000)
})

class Counter {
  n: number
  constructor(n: number) {
    this.n = n
  }
}
class Other extends Counter {}
class Empty {}
const positive: Validator = (value) => value.n > 0 || new Error('Bad')

describe('IForm: an object that is changed in place after its rule passed', () => {
  it.each([
    ['a Map', () => new Map([['a', 1]]), (v: any) => v.clear(), (v: any) => v.size > 0 || new Error('Bad')],
    ['a value in a Map', () => new Map([['a', 1]]), (v: any) => v.set('a', -1), (v: any) => v.get('a') > 0 || new Error('Bad')],
    ['a Set', () => new Set(['a']), (v: any) => v.delete('a'), (v: any) => v.size > 0 || new Error('Bad')],
    ['an instance', () => new Counter(1), (v: any) => (v.n = -1), positive],
    ['an instance in a list', () => [{ file: new Counter(1) }], (v: any) => (v[0].file.n = -1), (v: any) => positive(v[0].file)],
    ['an object without a prototype', () => Object.assign(Object.create(null), { n: 1 }), (v: any) => (v.n = -1), positive],
    ['an instance that refers to itself', () => Object.assign(new Counter(1), { self: null as unknown }), (v: any) => ((v.self = v), (v.n = -1)), positive],
  ])('%s: the submit is refused', async (_, make, change, rule) => {
    const f = setup({ value: make(), slow: 1 }, () => ({ value: rule, slow: () => sleep(20) }))
    f.submit()
    await pass(5)
    change(f.model.value)
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [{ name: ['value'], errors: ['Bad'] }], outOfDate: false }]])
  })

  it('and changed back: a rule that read it in between runs again', async () => {
    const f = setup({ value: new Counter(1), reads: 1, slow: 1 }, ({ model }) => ({
      reads: async () => (await sleep(10), model.value.n === 2 ? undefined : Promise.reject(new Error('Read 1'))),
      slow: () => sleep(40),
    }))
    f.submit()
    await pass(2)
    f.model.value.n = 2
    await pass(25)
    f.model.value.n = 1
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [{ name: ['reads'], errors: ['Read 1'] }] }]])
  })

  it.each([
    ['an instance', () => new Counter(1)],
    ['a list', () => [new Counter(1)]],
  ])('%s is replaced by an equal one, which is then changed and changed back: a rule that read it runs again', async (_, make) => {
    const f = setup({ value: make(), reads: 1, slow: 1 }, ({ model }) => ({
      reads: async () => (await sleep(20), (model.value[0] ?? model.value).n === 2 ? undefined : Promise.reject(new Error('Read 1'))),
      slow: () => sleep(50),
    }))
    f.submit()
    f.model.value = make()
    await pass(2)
    const one = () => f.model.value[0] ?? f.model.value
    one().n = 2
    await pass(30)
    one().n = 1
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [{ name: ['reads'], errors: ['Read 1'] }] }]])
  })

  it('an entry of a list is replaced by the same instances in a new list, and one is then changed and changed back', async () => {
    const one = new Counter(1)
    const f = setup({ value: [one], reads: 1, slow: 1 }, ({ model }) => ({
      reads: async () => (await sleep(20), model.value[0].n === 2 ? undefined : Promise.reject(new Error('Read 1'))),
      slow: () => sleep(50),
    }))
    f.submit()
    f.model.value = [one]
    await pass(2)
    f.model.value[0].n = 2
    await pass(30)
    f.model.value[0].n = 1
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [{ name: ['reads'], errors: ['Read 1'] }] }]])
  })

  it('a ref in a list, which Vue does not unwrap, is compared by its value', async () => {
    const f = setup({ value: [ref(1)], slow: 1 }, () => ({ value: (v) => v[0].value > 0 || new Error('Bad'), slow: () => sleep(20) }))
    f.submit()
    f.model.value[0].value = -1
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [{ name: ['value'], errors: ['Bad'] }] }]])
  })

  it('a date that is changed in place beside a value that is typed: one more round, not two', async () => {
    const f = setup({ day: new Date(1), note: '', slow: 1 }, () => ({ day: (v) => +v > 0 || new Error('Bad'), slow: () => sleep(20) }))
    f.submit()
    f.model.note = 'x'
    f.model.day.setTime(2)
    await f.answered()
    expect(f.events).toEqual([['finish', { day: new Date(2), note: 'x', slow: 1 }]])
    expect(f.runs.day).toBe(2)
  })

  it('nothing of the model is read any more when the submit has ended', async () => {
    let reads = 0
    const f = setup({ list: [{ get id() { return reads++, 1 }, name: 'a' }] }, () => ({ list: async () => {} }))
    f.submit()
    await f.answered()
    const before = reads
    f.model.list[0].name = 'b'
    await settle()
    expect(reads).toBe(before)
  })

  it('a Map in a model that is not reactive is compared when all have answered', async () => {
    const f = setup({ value: new Map([['a', 1]]), slow: 1 }, () => ({ value: (v) => v.size > 0 || new Error('Bad'), slow: () => sleep(20) }), { plain: true })
    f.submit()
    f.model.value.clear()
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [{ name: ['value'], errors: ['Bad'] }] }]])
  })

  // The limits that the contract names.
  it('an instance that is marked raw, or in a model that is not reactive, is not looked into', async () => {
    for (const plain of [false, true]) {
      const value = plain ? new Counter(1) : markRaw(new Counter(1))
      const f = setup({ value, slow: 1 }, () => ({ value: positive, slow: () => sleep(20) }), { plain })
      f.submit()
      value.n = -1
      await f.answered()
      expect(f.events.map(([name]) => name)).toEqual(['finish'])
      expect(f.runs.value).toBe(1)
      wrappers.pop()!.unmount()
      document.body.innerHTML = ''
    }
  })
  it('a model that is not reactive: a value that comes back before the answers is not seen', async () => {
    const f = setup({ value: 1, slow: 1 }, () => ({ value: () => true, slow: () => sleep(20) }), { plain: true })
    f.submit()
    f.model.value = 2
    await pass(5)
    f.model.value = 1
    await f.answered()
    expect(f.runs.value).toBe(1)
    expect(f.events.map(([name]) => name)).toEqual(['finish'])
  })
})

describe('IForm: the fields of a new round', () => {
  const needed = [{ required: true, message: 'Needed' }]

  it('a required field that appears with a changed value is checked', async () => {
    const f = setup({ type: 'p', slow: 1, tax: '' }, () => ({ slow: () => sleep(150) }), { loose: ['tax'] })
    f.submit()
    await settle()
    f.model.type = 'company'
    f.fields.value = [...f.fields.value, { name: 'tax', rules: needed }]
    await f.answered()
    expect(f.events).toEqual([refused({ type: 'company', slow: 1, tax: '' }, 'tax', 'Needed')])
  })

  it('a row that is added without any changed value is checked and is in finish', async () => {
    const f = setup({ rows: [{ n: 'a' }, { n: 'b' }], slow: 1 }, () => ({ slow: () => sleep(150) }), { loose: ['rows'] })
    f.fields.value = [...f.fields.value, { name: ['rows', 0, 'n'], rules: needed }]
    await settle()
    f.submit()
    await settle()
    f.fields.value = [...f.fields.value, { name: ['rows', 1, 'n'], rules: needed }]
    await f.answered()
    expect(f.events).toEqual([['finish', { rows: [{ n: 'a' }, { n: 'b' }], slow: 1 }]])
    f.model.rows[1].n = ''
    f.submit()
    await f.answered(2)
    expect(f.events[1]).toMatchObject(['finishFailed', { errorFields: [{ name: ['rows', 1, 'n'], errors: ['Needed'] }] }])
  })

  it('a field that a rule makes appear, by a value that it writes just before it answers', async () => {
    const f = setup({ type: 'p', tax: '' }, ({ model }) => ({ type: async () => (await null, void (model.type = 'company')) }), { loose: ['tax'] })
    const show = () => f.model.type === 'company' && f.fields.value.length === 1 && (f.fields.value = [...f.fields.value, { name: 'tax', rules: needed }])
    f.submit()
    for (let i = 0; i < 40 && !show(); i++) await null
    await f.answered()
    expect(f.events).toEqual([refused({ type: 'company', tax: '' }, 'tax', 'Needed')])
  })

  it('a field that is gone is not in finish, and its refusal does not count', async () => {
    const f = setup({ a: 1, slow: 1, b: '' }, () => ({ slow: () => sleep(150), b: () => new Error('Bad') }))
    f.submit()
    await settle()
    f.fields.value = f.fields.value.slice(0, 2)
    await f.answered()
    expect(f.events).toEqual([['finish', { a: 1, slow: 1 }]])
  })

  it('a field that is gone and whose rule never answers does not keep the submit waiting', async () => {
    const f = setup({ a: 1, b: 1 }, () => ({ b: () => new Promise(() => {}) }))
    f.submit()
    await settle()
    f.fields.value = f.fields.value.slice(0, 1)
    await f.answered(1, 300)
    expect(f.events).toEqual([['finish', { a: 1 }]])
  })

  it('a field that gets another name is in finish under the new one', async () => {
    const f = setup({ a: 1, slow: 1, b: 2, c: 9 }, () => ({ slow: () => sleep(150) }), { loose: ['c'] })
    f.submit()
    await settle()
    f.fields.value = [...f.fields.value.slice(0, 2), { name: 'c' }]
    await f.answered()
    expect(f.events).toEqual([['finish', { a: 1, slow: 1, c: 9 }]])
  })

  it('a field that appears and is validated by the page is followed from then on', async () => {
    const f = setup({ slow: 1, tax: 'x' }, () => ({ slow: () => sleep(150) }), { loose: ['tax'] })
    f.submit()
    await settle()
    f.fields.value = [...f.fields.value, { name: 'tax', rules: needed }]
    await settle()
    await expect(f.form().validate(['tax'])).resolves.toEqual({ tax: 'x' })
    f.model.tax = ''
    await f.answered()
    expect(f.events).toEqual([refused({ slow: 1, tax: '' }, 'tax', 'Needed')])
  })

  it('a field with rules that becomes required during the check: the same', async () => {
    const rules = [{ validator: () => true }]
    const f = setup({ slow: 1, b: '' }, () => ({ slow: () => sleep(150) }))
    f.fields.value = [f.fields.value[0]!, { name: 'b', rules }]
    await settle()
    f.submit()
    await settle()
    f.fields.value = [f.fields.value[0]!, { name: 'b', rules, required: true }]
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [{ name: ['b'] }], outOfDate: false }]])
  })

  it('a field that becomes required during the check is checked for it', async () => {
    const f = setup({ slow: 1, b: '' }, () => ({ slow: () => sleep(150) }))
    f.submit()
    await settle()
    f.fields.value = [f.fields.value[0]!, { name: 'b', required: true }]
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [{ name: ['b'] }], outOfDate: false }]])
  })
})

describe('IForm: values that go on changing', () => {
  it('typing for 2 s while a rule takes 50 ms: a few runs, and finish soon after the last key', async () => {
    const f = setup({ slug: 'a', note: '' }, () => ({ slug: () => sleep(50) }))
    f.submit()
    for (const end = Date.now() + 2000; Date.now() < end; await pass(20)) f.model.note += 'x'
    const last = Date.now()
    await f.answered()
    expect(f.events).toEqual([['finish', { slug: 'a', note: f.model.note }]])
    expect(f.runs.slug).toBeLessThanOrEqual(4)
    expect(Date.now() - last).toBeLessThan(1500)
  }, 10_000)

  it('typing for 7 s: the submit does not fail', async () => {
    const f = setup({ slug: 'a', note: '' }, () => ({ slug: () => sleep(20) }))
    f.submit()
    for (const end = Date.now() + 7000; Date.now() < end; await pass(10)) f.model.note += 'x'
    await f.answered()
    expect(f.events).toEqual([['finish', { slug: 'a', note: f.model.note }]])
    expect(f.causes).toEqual([])
  }, 20_000)

  it.each([['a field of the form', []], ['only in the model', ['files']]])('the progress of an upload, %s', async (_, loose) => {
    const f = setup({ title: 'a', files: [{ percent: 0 }] }, () => ({ title: () => sleep(30) }), { loose })
    f.submit()
    const timer = setInterval(() => f.model.files[0].percent++, 10)
    setTimeout(() => clearInterval(timer), 1500)
    const start = Date.now()
    await f.answered()
    clearInterval(timer)
    expect(f.events.map(([name]) => name)).toEqual(['finish'])
    if (loose.length) {
      expect(f.runs.title).toBe(1)
      expect(Date.now() - start).toBeLessThan(1000)
    } else expect(f.runs.title).toBeLessThanOrEqual(4)
  }, 10_000)
})

describe('IForm: how long a submit waits for the values to rest', () => {
  it('a field that the page writes for ever: the submit ends after 60 seconds of waiting, as out of date', async () => {
    const f = setup({ clock: 0, slug: 'a' }, () => ({ slug: () => sleep(50) }))
    f.submit()
    const timer = setInterval(() => f.model.clock++, 40)
    await pass(59_000)
    expect(f.events).toEqual([])
    await pass(2500)
    clearInterval(timer)
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [], outOfDate: true }]])
    expect(f.causes).toEqual(['validation_limit'])
    expect(f.runs.slug).toBe(3)
    await pass(1000)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('a person who types, rests for less than a round and types again, 30 times: the submit does not fail', async () => {
    const f = setup({ note: '', slug: 'a' }, () => ({ slug: () => sleep(200) }))
    f.submit()
    for (let i = 0; i < 30; i++) {
      for (let key = 0; key < 8; key++) (f.model.note += 'x'), await pass(100)
      await pass(350)
    }
    await pass(2000)
    expect(f.events).toEqual([['finish', { note: 'x'.repeat(240), slug: 'a' }]])
  })

  it.each(['a reset', 'an unmount', 'a newer submit'])('%s ends a submit that waits for the values to rest, and its timer', async (how) => {
    const f = setup({ slug: 'a', note: '' }, () => ({ slug: () => sleep(10) }))
    f.submit()
    for (let i = 0; i < 6; i++) (f.model.note += 'x'), await pass(9)
    const runs = f.runs.slug!
    if (how === 'a reset') f.form().resetFields()
    else if (how === 'an unmount') wrappers.pop()!.unmount()
    else f.submit()
    await pass(5000)
    expect(vi.getTimerCount()).toBe(0)
    expect(f.events.map(([name]) => name)).toEqual(how === 'a newer submit' ? ['finish'] : [])
    expect(f.runs.slug).toBe(how === 'a newer submit' ? runs + 1 : runs)
  })

  it.each([['some fields', ['other']], ['the whole form', undefined]])('a validate() of %s while the form waits for the values to rest: one more round, not two', async (_, names) => {
    const f = setup({ note: '', slug: 'a', other: 1 }, () => ({ slug: () => sleep(250), other: () => true }))
    f.submit()
    for (let i = 0; i < 20; i++) (f.model.note += 'x'), await pass(50)
    await pass(150)
    expect(f.runs.slug).toBe(3)
    const call = f.form().validate(names)
    await pass(names ? 0 : 250)
    await expect(call).resolves.toMatchObject({ other: 1 })
    if (names) expect(f.events).toEqual([])
    await pass(2000)
    expect(f.events).toEqual([['finish', { note: 'x'.repeat(20), slug: 'a', other: 1 }]])
    expect(f.runs.slug).toBe(4)
  })

  it('the time of the submit runs out while it waits for the values to rest: out of date', async () => {
    const f = setup({ note: '', slug: 'a' }, () => ({ slug: () => sleep(10) }), { timeout: 200 })
    f.submit()
    // The last key comes before the form begins to wait, so nothing changes while it does.
    for (let i = 0; i < 4; i++) (f.model.note += 'x'), await pass(9)
    await pass(200)
    expect(f.events).toMatchObject([['finishFailed', { reason: 'timeout', outOfDate: true }]])
    await pass(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('a rule that corrects a value, which makes another rule correct one: no timer, the page does not wait', async () => {
    const f = setup({ a: ' x', b: '' }, ({ model }) => ({ a: async (value) => void (model.a = value.trim()), b: async () => void (model.b = model.a) }))
    f.submit()
    for (let i = 0; i < 200; i++) await null
    expect(f.events).toEqual([['finish', { a: 'x', b: 'x' }]])
  })
})

/** What the form needs to know of a `dayjs` or `moment` value. `cached` differs between two that are the same moment. */
class Day {
  time: Date
  cached = Math.random()
  constructor(time: number) {
    this.time = new Date(time)
  }
  valueOf() { return this.time.getTime() }
  isSame(other: Day) { return +this === +other }
  format() { return this.time.toISOString() }
}

describe('IForm: a rule that writes an equal value each time', () => {
  it.each([
    ['an instance', () => new Counter(5)],
    ['a value of a date library', () => new Day(86_400_000)],
    ['the same, marked raw', () => markRaw(new Day(86_400_000))],
    ['a Map', () => new Map([['a', { n: 1 }]])],
    ['a Set', () => new Set([1, 2])],
    ['a date', () => new Date(5)],
    ['an object without a prototype', () => Object.assign(Object.create(null), { n: 1 })],
  ])('%s: finish', async (_, make) => {
    const f = setup({ value: make(), slow: 1 }, ({ model }) => ({ value: async () => (await null, void (model.value = make())), slow: () => sleep(5) }))
    f.submit()
    await f.answered()
    expect(f.events.map(([name]) => name)).toEqual(['finish'])
    expect(f.runs.value).toBe(1)
  })

  it.each([
    ['instances with another content', () => new Counter(1), () => new Counter(2)],
    ['days of another time', () => new Day(1), () => new Day(2)],
    ['files, which have nothing to compare', () => new File(['a'], 'a'), () => new File(['b'], 'b')],
    ['instances without fields', () => new Empty(), () => new Empty()],
    ['instances of other classes with the same fields', () => new Counter(1), () => new Other(1)],
    ['a Map with another key', () => new Map([['a', 1]]), () => new Map([['b', 1]])],
    ['dates of another time', () => new Date(1), () => new Date(2)],
  ])('%s are different: every field is checked again', async (_, before, after) => {
    const f = setup({ value: before(), slow: 1 }, () => ({ value: () => true, slow: () => sleep(10) }))
    f.submit()
    f.model.value = after()
    await f.answered()
    expect(f.events.map(([name]) => name)).toEqual(['finish'])
    expect(f.runs.value).toBe(2)
  })
})

describe('IForm: other findings of the review', () => {
  it('a form with a date in it: one round', async () => {
    const f = setup({ day: new Date(5), list: [{ at: new Date(6) }] }, () => ({ day: async () => {}, list: () => true }))
    f.submit()
    await f.answered()
    expect(f.events).toEqual([['finish', { day: new Date(5), list: [{ at: new Date(6) }] }]])
    expect(f.runs).toEqual({ day: 1, list: 1 })
  })

  it.each(['at once', 'one after the other'])('one rule that validates a shared field 200 times, %s: finish', async (how) => {
    const f = setup({ rows: 1, total: 1 }, ({ form }) => ({
      rows: async () => {
        await null
        for (let i = 0; i < 200; i++) {
          const call = form().validate(['total']).catch(() => {})
          if (how !== 'at once') await call
        }
      },
      total: () => true,
    }))
    f.submit()
    await f.answered()
    expect(f.events).toEqual([['finish', { rows: 1, total: 1 }]])
  })

  it('a check that hangs and was started twice: 500 calls for another field are answered', async () => {
    const f = setup({ a: 1, b: 1 }, () => ({ a: () => new Promise(() => {}), b: () => true }))
    for (let i = 0; i < 2; i++) f.form().validate(['a']).catch(() => {})
    for (let i = 0; i < 500; i++) await expect(f.form().validate(['b'])).resolves.toEqual({ b: 1 })
  })

  it('a rule that writes a new value each time does not block the page while the form goes on', async () => {
    const f = setup({ n: 0, other: 1 }, ({ model }) => ({ other: async () => (await null, void model.n++) }))
    // The rules that ran since the event loop had its last turn.
    let since = 0
    let most = 0
    let timer = setImmediate(function turn() {
      most = Math.max(most, f.runs.other! - since)
      since = f.runs.other!
      timer = setImmediate(turn)
    })
    f.submit()
    await f.answered()
    clearImmediate(timer)
    expect(f.causes).toEqual(['validation_limit'])
    expect(f.runs.other).toBe(11)
    expect(most).toBeLessThanOrEqual(4)
  }, 10_000)

  it('two rules that validate each other in a form of 500 fields are stopped after few runs', async () => {
    const names = Array.from({ length: 500 }, (_, i) => `f${i}`)
    const f = setup(Object.fromEntries(names.map((name) => [name, 1])), ({ form }) => Object.fromEntries(names.map((name, i) =>
      [name, async () => (await null, void (i < 2 && form().validate([`f${1 - i}`]).catch(() => {})))])))
    f.submit()
    await f.answered()
    expect(f.causes).toEqual(['validation_limit'])
    expect(f.runs.f0! + f.runs.f1!).toBeLessThan(2000)
  }, 20_000)

  it.each([['', 25_000], [', and write a new value', 55_000]])('500 rules that each validate the whole form%s: a bounded number of rules runs', async (what, most) => {
    const names = Array.from({ length: 500 }, (_, i) => `f${i}`)
    const f = setup(Object.fromEntries(names.map((name) => [name, 1])), ({ form, model }) => Object.fromEntries(names.map((name) =>
      [name, async () => (await null, what && model[name]++, void form().validate().catch(() => {}))])))
    f.submit()
    await f.answered()
    expect(f.causes).toEqual(['validation_limit'])
    expect(Object.values(f.runs).reduce((sum, n) => sum + n, 0)).toBeLessThan(most)
  }, 30_000)

  it('validate() of some names tells what is refused in the order of the form, each field once', async () => {
    const f = setup({ a: 1, b: 1 }, () => ({ a: () => new Error('A'), b: () => new Error('B') }))
    await expect(f.form().validate(['b', 'a', 'b'])).rejects.toMatchObject({ errorFields: [{ name: ['a'] }, { name: ['b'] }] })
  })

  it('the error summary of a refused submit is gone after finish, and a later error of a blur does not bring it back', async () => {
    const f = setup({ title: '' }, () => ({ title: (value) => !!value || new Error('Needed') }), { summary: true })
    const summary = () => document.querySelector('[data-part="summary"]')
    f.submit()
    await f.answered()
    expect(summary()).not.toBeNull()
    f.model.title = 'typed'
    f.submit()
    await f.answered(2)
    f.model.title = ''
    await f.form().validate().catch(() => {})
    await settle()
    expect(summary()).toBeNull()
  })

  it('a rule that cannot be read: finishFailed, and the next submit is answered', async () => {
    let broken = true
    const f = setup({ a: 1 }, () => ({}))
    f.fields.value = [{ name: 'a', rules: [{ validator: () => true, get message() { if (broken) throw new Error('Broken'); return undefined } }] }]
    await settle()
    f.submit()
    await f.answered()
    broken = false
    f.submit()
    await f.answered(2)
    expect(f.events.map(([name]) => name)).toEqual(['finishFailed', 'finish'])
    // The check that broke does not wait for ever: these calls would be refused beside one.
    for (let i = 0; i < 1100; i++) await f.form().validate()
  })
})
