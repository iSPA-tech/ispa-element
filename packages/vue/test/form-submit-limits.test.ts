import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reactive, ref } from 'vue'
import { IForm, IFormItem } from '../src/index.ts'

// The findings of the third independent review (round 8 in GOAL-v3.6-VALIDATION-REVIEW.md). `finish` has the values that every rule judged,
// every submit is answered, and a submit repeats its rules a few times at most.

type Values = Record<string, any>
type FormApi = { validate(names?: string[]): Promise<Values> }
type Validator = (value: any) => unknown

const wrappers: Array<{ unmount(): void }> = []
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})
const later = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await flushPromises()
    await later(0)
  }
}

/** A form with one field for each value. A list instead of a validator is the rules themselves. */
function setup(initial: Values, own: (model: Values) => Record<string, Validator | unknown[]>, props: Values = {}) {
  const model: Values = reactive<Values>(initial)
  const form = ref<FormApi>()
  const events: Array<[string, any]> = []
  const runs: Record<string, number> = {}
  const rules = Object.fromEntries(Object.entries(own(model)).map(([name, rule]) => {
    runs[name] = 0
    return [name, Array.isArray(rule) ? rule : [{ validator: (_: unknown, value: unknown) => (runs[name]!++, rule(value)) }]]
  }))
  wrappers.push(
    mount(
      {
        components: { IForm, IFormItem },
        setup: () => ({ model, form, rules, props, names: Object.keys(initial), log: (name: string, payload: unknown) => events.push([name, payload]) }),
        template: `<IForm ref="form" :model="model" v-bind="props" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
          <IFormItem v-for="name in names" :key="name" :label="name" :name="name" :rules="rules[name]"><span /></IFormItem>
        </IForm>`,
      },
      { attachTo: document.body },
    ),
  )
  return {
    model, events, runs,
    form: () => form.value!,
    names: () => events.map(([name]) => name),
    submit: () => void document.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true })),
    async answered(count = 1, ms = 4000) {
      for (const end = Date.now() + ms; Date.now() < end && events.length < count; ) await later(2)
      await settle()
    },
  }
}
const refused = (values: Values, name: string, error: string) => ['finishFailed', { values, errorFields: [{ name: [name], errors: [error], warnings: [] }], outOfDate: false }]
const needs = (ok: boolean) => ok || new Error('Wrong')

describe('IForm: a validator that changes the value it gets', () => {
  it.each<[string, Values, (model: Values) => Record<string, Validator>, string]>([
    ['removes an entry', { rows: [3, 1, 2], total: 3 }, (model) => ({ rows: (value) => (value.pop(), true), total: (value) => needs(value === model.rows.length - 1) }), 'total'],
    ['sorts the list', { rows: ['b', '', 'a'], best: '' }, (model) => ({ rows: (value) => (value.sort(), true), best: (value) => needs(value === model.rows[0]) }), 'best'],
    ['counts up in an object', { p: { from: 1, to: 5 }, max: 4 }, (model) => ({ p: (value) => (value.to++, true), max: (value) => needs(model.p.to <= value) }), 'max'],
  ])('%s: the other rules judge the model, and a pair they refuse is refused', async (_, initial, rules, name) => {
    const f = setup(structuredClone(initial), rules)
    f.submit()
    await f.answered()
    expect(f.events).toEqual([refused(initial, name, 'Wrong')])
  })

  it.each<[string, Values, (model: Values) => Record<string, Validator>]>([
    ['removes an entry', { rows: [3, 1, 2], total: 3 }, (model) => ({ rows: (value) => (value.pop(), true), total: (value) => needs(value === model.rows.length) })],
    ['sorts the list', { rows: ['b', '', 'a'], best: 'b' }, (model) => ({ rows: (value) => (value.sort(), true), best: (value) => needs(value === model.rows[0]) })],
    ['counts up in an object', { p: { from: 1, to: 5 }, max: 5 }, (model) => ({ p: (value) => (value.to++, true), max: (value) => needs(model.p.to <= value) })],
  ])('%s: finish has the values of the model, which the rules accepted', async (_, initial, rules) => {
    const f = setup(structuredClone(initial), rules)
    f.submit()
    await f.answered()
    expect(f.events).toEqual([['finish', initial]])
    expect(f.model).toEqual(initial)
  })

  it.each([
    ['a validator', (act: (value: string[]) => void) => ({ validator: (_: unknown, value: string[]) => (act(value), true) })],
    ['an asyncValidator', (act: (value: string[]) => void) => ({ asyncValidator: async (_: unknown, value: string[]) => act(value) })],
    ['a transform', (act: (value: string[]) => void) => ({ type: 'array', transform: (value: string[]) => (act(value), value) })],
  ])('%s of the same field that empties the list: the next rule still gets the value of the model', async (_, rule) => {
    const f = setup({ tags: ['a', ''] }, () => ({ tags: [rule((value) => value.splice(0, 2)), { validator: (_: unknown, value: string[]) => needs(value.length === 0) }] }))
    f.submit()
    await f.answered()
    expect(f.events).toEqual([refused({ tags: ['a', ''] }, 'tags', 'Wrong')])
  })
})

class Node {
  next?: unknown
  parent?: unknown
  n = 1
}
function chain(length: number) {
  const first = new Node()
  let last = first
  for (let i = 1; i < length; i++) last = last.next = new Node()
  return first
}
const loop = () => {
  const plain: Values = { n: 1 }
  plain.self = plain
  return Object.assign(new Node(), { next: plain })
}
const tree = () => {
  const root: Values = { id: 1, children: [] }
  root.children.push({ id: 2, parent: root, children: [] })
  return new Map([['root', root]])
}

describe('IForm: a submit is always answered', () => {
  it.each<[string, () => any, (value: any) => void]>([
    ['an instance with a plain object that refers to itself', loop, (value) => (value.next.n = 2)],
    ['a Map of plain tree nodes with a parent', tree, (value) => (value.get('root').children[0].id = 9)],
    ['a chain of 2000 instances', () => chain(2000), (value) => { for (let i = 1; i < 2000; i++) value = value.next; value.n = 2 }],
    ['a chain of 20,000 instances', () => chain(20_000), (value) => { for (let i = 1; i < 20_000; i++) value = value.next; value.n = 2 }],
  ])('%s: finish, and a change at its end is seen', async (_, make, change) => {
    const f = setup({ value: make(), slow: 1 }, () => ({ value: () => true, slow: () => later(20) }))
    f.submit()
    await f.answered()
    expect(f.names()).toEqual(['finish'])
    expect(f.runs.value).toBe(1)
    f.submit()
    change(f.model.value)
    await f.answered(2)
    expect(f.names()).toEqual(['finish', 'finish'])
    expect(f.runs.value).toBe(3)
  }, 20_000)

  it('equal values that refer to themselves are the same', async () => {
    const f = setup({ value: loop(), slow: 1 }, () => ({ value: () => true, slow: () => later(20) }))
    f.submit()
    f.model.value = loop()
    await f.answered()
    expect(f.names()).toEqual(['finish'])
    expect(f.runs.value).toBe(1)
  })

  class Broken {
    isSame() { return true }
    format() { if (broken) throw new Error('Broken'); return 'x' }
  }
  class Failing {
    n = 1
    constructor() { Object.defineProperty(this, 'bad', { enumerable: true, get: () => { if (broken) throw new Error('Broken'); return 1 } }) }
  }
  class Endless {
    constructor() { Object.defineProperty(this, 'more', { enumerable: true, get: () => new Endless() }) }
  }
  let broken = false
  it.each([
    ['a format() that throws', () => new Broken()],
    ['a getter that throws', () => new Failing()],
  ].flatMap(([what, make]) => ['from the start', 'during the check', 'after a value changed'].map((when) => [what, when, make] as [string, string, () => unknown])))('%s, %s: one finishFailed, the error in the console, and the next submit works', async (_, when, make) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    broken = when === 'from the start'
    const f = setup({ value: make(), note: '', slow: 1 }, () => ({ slow: () => later(20) }))
    f.submit()
    await settle()
    broken = true
    if (when === 'after a value changed') f.model.note = 'x'
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [], outOfDate: true }]])
    expect(f.events[0]![1].values).toMatchObject({ slow: 1 })
    expect(error).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[data-status="validating"]')).toBeNull()
    broken = false
    f.submit()
    await f.answered(2)
    expect(f.names()).toEqual(['finishFailed', 'finish'])
  })

  it('a getter that throws and a validate() during the submit: one finishFailed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    broken = false
    const f = setup({ value: new Failing(), slow: 1 }, () => ({ slow: () => later(20) }))
    f.submit()
    await settle()
    broken = true
    await expect(f.form().validate(['slow'])).resolves.toEqual({ slow: 1 })
    await f.answered()
    expect(f.names()).toEqual(['finishFailed'])
    broken = false
  })

  it('a value without an end, whose getter makes a new object each time: finishFailed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const f = setup({ value: new Endless(), slow: 1 }, () => ({ slow: () => true }))
    f.submit()
    await f.answered(1, 20_000)
    expect(f.events).toMatchObject([['finishFailed', { values: { slow: 1 }, errorFields: [], outOfDate: true }]])
  }, 30_000)

  it('an error in the finish handler of the page is not taken for one of the form', async () => {
    const failed: unknown[] = []
    const seen: unknown[] = []
    wrappers.push(mount(
      { components: { IForm, IFormItem }, setup: () => ({ model: reactive({ a: 1 }), save: () => { throw new Error('Page') }, failed }), template: '<IForm :model="model" @finish="save" @finish-failed="failed.push($event)"><IFormItem name="a"><span /></IFormItem></IForm>' },
      { attachTo: document.body, global: { config: { errorHandler: (error) => void seen.push(error) } } },
    ))
    document.querySelector('form')!.requestSubmit()
    await settle()
    expect(failed).toEqual([])
    expect(seen).toMatchObject([{ message: 'Page' }])
  })
})

describe('IForm: rules that go on in the same turn of the promise queue', () => {
  it.each([1, 2, 5])('after %i awaits the first writes, the second reads and the third puts back: refused', async (awaits) => {
    const wait = async () => { for (let i = 0; i < awaits; i++) await null }
    const f = setup({ password: 'old', a: 1, confirm: 'new', b: 1 }, (model) => ({
      a: async () => { const first = f.runs.a === 1; await wait(); if (first) model.password = 'new' },
      confirm: async (value) => { await wait(); if (value !== model.password) throw new Error('Differs') },
      b: async () => { const first = f.runs.b === 1; await wait(); if (first) model.password = 'old' },
    }))
    f.submit()
    await f.answered()
    expect(f.events).toEqual([refused({ password: 'old', a: 1, confirm: 'new', b: 1 }, 'confirm', 'Differs')])
  })
})

class Money {
  constructor(public amount: number) {}
  isSame(other: Money) { return this.amount === other.amount }
}

describe('IForm: what counts as a change', () => {
  it('an object with isSame() that is no date is compared by its fields', async () => {
    const f = setup({ m: new Money(5), paid: 7 }, (model) => ({ m: () => true, paid: async (value) => { await later(20); if (value !== model.m.amount) throw new Error('Differs') } }))
    f.submit()
    f.model.m = new Money(7)
    await f.answered()
    expect(f.events).toEqual([['finish', { m: new Money(7), paid: 7 }]])
    expect(f.runs.m).toBe(2)
  })

  it('and one that is changed in place after its rule passed is refused', async () => {
    const f = setup({ m: new Money(5), slow: 1 }, () => ({ m: (value) => needs(value.amount > 0), slow: () => later(20) }))
    f.submit()
    f.model.m.amount = -1
    await f.answered()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [{ name: ['m'], errors: ['Wrong'] }] }]])
  })

  it.each<[string, () => Values[], (rows: Values[]) => void]>([
    ['a property beside it', () => [{ qty: 1, get key() { return Math.random() } }], (rows) => (rows[0]!.qty = 2)],
    ['a new entry', () => [{ qty: 1, get key() { return Math.random() } }], (rows) => rows.push({ qty: 1 })],
    ['a property beside a file that is made anew', () => [{ qty: 1, get key() { return new File([], 'a') } }], (rows) => (rows[0]!.qty = 2)],
  ])('a getter that gives something else at each read does not hide the change of %s', async (_, make, change) => {
    const total = (rows: Values[]) => rows.reduce((sum, row) => sum + row.qty, 0)
    const f = setup({ rows: make(), total: 2 }, (model) => ({ rows: () => true, total: async (value) => { await later(20); if (value !== total(model.rows)) throw new Error('Differs') } }))
    f.submit()
    change(f.model.rows)
    await f.answered()
    expect(f.names()).toEqual(['finish'])
    expect(total(f.events[0]![1].rows)).toBe(2)
    expect(f.runs.rows).toBe(2)
  })

  it('a getter that gives something else at each read is itself no change', async () => {
    const f = setup({ rows: [{ get key() { return Math.random() } }], slow: 1 }, () => ({ rows: () => true, slow: () => later(20) }))
    f.submit()
    await f.answered()
    expect(f.names()).toEqual(['finish'])
    expect(f.runs.rows).toBe(1)
  })
})

describe('IForm: how often a submit repeats its rules', () => {
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms)
  /** Writes a field each `every` ms, for `time` ms. */
  function writes(f: ReturnType<typeof setup>, every: number, time: number) {
    const timer = setInterval(() => f.model.note++, every)
    setTimeout(() => clearInterval(timer), time)
  }
  const OUT = ['finishFailed', { errorFields: [], outOfDate: true }]

  // The rows of the finding, and progress that comes in step with the rounds of a fast rule.
  const CASES: Array<[number, number]> = [[500, 1000], [400, 900], [100, 450], [400, 100], [350, 50], [2000, 1000], [700, 600]]
  // Where a round fits between two writes, the submit does not wait for the last one.
  it.each(CASES)('a write each %i ms for 20 s and a rule of %i ms: finish, after few runs', async (every, takes) => {
    vi.useFakeTimers()
    const f = setup({ note: 0, slug: 'a' }, () => ({ slug: () => later(takes) }))
    f.submit()
    writes(f, every, 20_050)
    await pass(30_000)
    expect(f.events).toEqual([['finish', { note: every <= takes ? f.model.note : expect.any(Number), slug: 'a' }]])
    expect(f.runs.slug).toBeLessThanOrEqual(8)
  })

  it.each(CASES.slice(0, 3))('a write each %i ms that never stops and a rule of %i ms: only the 60 seconds of waiting end the submit, after 3 runs', async (every, takes) => {
    vi.useFakeTimers()
    const f = setup({ note: 0, slug: 'a' }, () => ({ slug: () => later(takes) }))
    f.submit()
    writes(f, every, 1e9)
    await pass(60_000)
    expect(f.events).toEqual([])
    await pass(6000)
    expect(f.events).toMatchObject([OUT])
    expect(f.runs.slug).toBe(3)
  })

  it('a person who types with irregular pauses for 40 s: finish, after few runs', async () => {
    vi.useFakeTimers()
    const f = setup({ note: 0, slug: 'a' }, () => ({ slug: () => later(400) }))
    f.submit()
    for (let i = 0; i < 40; i++) f.model.note++, await pass([90, 700, 200, 1500, 350, 2400, 120, 1000, 450, 3000][i % 10]!)
    await pass(12_000)
    expect(f.events).toEqual([['finish', { note: expect.any(Number), slug: 'a' }]])
    expect(f.runs.slug).toBeLessThanOrEqual(12)
  })

  it('progress in step with the rounds, always during the rule and never while the form waits: finish', async () => {
    vi.useFakeTimers()
    const f = setup({ note: 0, slug: 'a' }, () => ({ slug: () => later(100) }))
    f.submit()
    for (const wait of [50, 100, 100]) await pass(wait), f.model.note++
    // The rounds would start at 600, 1000, 1400 and so on.
    for (let i = 0; i < 40; i++) await pass(400), f.model.note++
    await pass(3000)
    expect(f.names()).toEqual(['finish'])
    expect(f.runs.slug).toBeLessThanOrEqual(8)
  })

  it('a person who pauses a little longer than the form waits, 35 times: few runs, because it waits longer each time', async () => {
    vi.useFakeTimers()
    const f = setup({ note: 0, slug: 'a' }, () => ({ slug: () => later(200) }))
    f.submit()
    for (let i = 0; i < 35; i++) {
      for (let key = 0; key < 5; key++) f.model.note++, await pass(100)
      await pass(400)
    }
    await pass(5000)
    expect(f.events).toEqual([['finish', { note: 175, slug: 'a' }]])
    expect(f.runs.slug).toBeLessThanOrEqual(6)
  })

  it.each([[0, 5000], [300, 10_000]])('a rule of %i ms that sets a registered field to checking and back in every round: 10 more rounds, then finishFailed', async (takes, within) => {
    vi.useFakeTimers()
    const f = setup({ slug: 'a', state: 'ok' }, (model) => ({
      slug: async () => {
        model.state = 'checking'
        await (takes ? later(takes) : null)
        model.state = 'ok'
      },
    }))
    f.submit()
    await pass(within)
    expect(f.events).toMatchObject([OUT])
    expect(f.runs.slug).toBe(11)
    await pass(100_000)
    expect(f.runs.slug).toBe(11)
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each(['the rounds', 'the time'])('the console of a development build names the limit that was reached: %s', async (limit) => {
    vi.useFakeTimers()
    vi.stubEnv('NODE_ENV', 'development')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const f = setup({ note: 0, slug: 'a' }, (model) => ({ slug: async () => (await later(200), void (limit === 'the rounds' && model.note++)) }))
    f.submit()
    if (limit === 'the time') writes(f, 100, 1e9)
    await pass(70_000)
    const said = warn.mock.calls.map(([message]) => String(message)).filter((message) => message.includes('IForm'))
    expect(said).toHaveLength(1)
    expect(said[0]).toContain(limit === 'the rounds' ? 'after 10 more rounds' : 'after 60 seconds')
    expect(said[0]).toContain('for: "note".')
    expect(said[0]).not.toContain('validate()')
  })
})
