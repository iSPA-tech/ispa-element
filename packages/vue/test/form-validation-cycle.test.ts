import { flushPromises, mount } from '@vue/test-utils'
import vue from '@vitejs/plugin-vue'
import path from 'node:path'
import { build } from 'vite'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { reactive, ref } from 'vue'
import { IForm, IFormItem } from '../src/index.ts'

// Rules that call `validate()`. One submit or one `validate()` of the page causes a chain of validations, also across an `await`; the form
// has to end a chain that would go on for ever, and must leave the ones that end by themselves alone.

type Values = Record<string, any>
type FormApi = { validate(names?: string[]): Promise<Values>; resetFields(names?: string[]): void }
type Tools = { form: () => FormApi; model: Values; submit: () => void }
type Validator = (rule: unknown, value: any) => unknown

// A rule stops by itself after this many runs, far above what the form allows, so that a form without a limit fails and does not hang.
const STOP = 3000
const LIMIT = 'validation_limit'

let warn: MockInstance
beforeEach(() => void (warn = vi.spyOn(console, 'warn').mockImplementation(() => {})))
const wrappers: Array<{ unmount(): void }> = []
// The time of the rules and of the form goes on only when a test says so, so no result depends on how busy the machine is, and the rests that a
// late round waits for cost nothing. The event loop itself stays real.
beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] }))
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
  vi.useRealTimers()
  warn.mockRestore()
  vi.unstubAllEnvs()
})
/** Three turns of the event loop, each a millisecond of the clock. */
const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await flushPromises()
    await vi.advanceTimersByTimeAsync(1)
  }
}
/** The clock goes on until this is so, but not further than 5 seconds: the form has to be ready by then. */
const until = async (done: () => boolean) => {
  const end = Date.now() + 5000
  await settle()
  while (!done() && Date.now() < end && vi.getTimerCount()) {
    await vi.advanceTimersToNextTimerAsync()
    await settle()
  }
}

function setup(initial: Values, validators: (tools: Tools) => Record<string, Validator>) {
  const model = reactive<Values>({ ...initial })
  const form = ref<FormApi>()
  const events: Array<[string, any]> = []
  const causes: string[] = []
  const runs: Record<string, number> = {}
  const submit = () => void document.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }))
  const own = validators({ form: () => form.value!, model, submit })
  const fields = Object.keys(initial).map((name) => {
    runs[name] = 0
    const validator = own[name]
    return { name, rules: validator && [{ validator: (rule: unknown, value: unknown) => (++runs[name]! > STOP ? true : validator(rule, value)) }] }
  })
  const w = mount(
    {
      components: { IForm, IFormItem },
      setup: () => ({
        model, form, fields,
        ended: ({ cause }: { cause: string }) => causes.push(cause),
        log: (name: string, payload: unknown) => events.push([name, JSON.parse(JSON.stringify(payload))]),
      }),
      template: `<IForm ref="form" :model="model" :submit-ended="ended" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
        <IFormItem v-for="field in fields" :key="field.name" :label="field.name" :name="field.name" :rules="field.rules"><span /></IFormItem>
      </IForm>`,
    },
    { attachTo: document.body },
  )
  wrappers.push(w)
  const total = () => Object.values(runs).reduce((sum, n) => sum + n, 0)
  return {
    w, model, events, causes, runs, submit, total,
    form: () => form.value!,
    shown: () => [...document.querySelectorAll('.i-form-item')].map((el) => [el.getAttribute('data-status'), el.querySelector('[data-part="help"]')?.textContent ?? '']),
    busy: () => document.querySelectorAll('[data-status="validating"]').length,
    /** Waits until no rule has started for a while. */
    async rests() {
      let before = -1
      while (before !== total() && total() <= STOP) {
        before = total()
        for (let i = 0; i < 3; i++) await settle()
      }
    },
  }
}

type How = 'at once' | 'after an await' | 'awaited, after an await'
const HOWS: How[] = ['at once', 'after an await', 'awaited, after an await']
/** A rule that validates these fields (all without names) each time it runs, and passes. */
const calls = (form: () => FormApi, how: How, names?: string[]): Validator =>
  how === 'at once'
    ? () => (form().validate(names).catch(() => {}), true)
    : async () => {
        await null
        const call = form().validate(names).catch(() => {})
        if (how.startsWith('awaited')) await call
      }

const LOOPS: Array<[string, (form: () => FormApi, how: How) => Record<string, Validator>]> = [
  ['two rules that validate the field of each other', (form, how) => ({ a: calls(form, how, ['b']), b: calls(form, how, ['a']) })],
  ['three rules in a ring', (form, how) => ({ a: calls(form, how, ['b']), b: calls(form, how, ['c']), c: calls(form, how, ['a']) })],
  ['a rule that validates its own field', (form, how) => ({ a: calls(form, how, ['a']) })],
  ['a rule that validates the whole form', (form, how) => ({ a: calls(form, how), b: () => true })],
  ['every rule validates the whole form', (form, how) => ({ a: calls(form, how), b: calls(form, how), c: calls(form, how) })],
]
const VALUES = { a: 1, b: 1, c: 1 }

describe.each(LOOPS)('IForm: %s', (_, rules) => {
  it.each(HOWS)('%s: the submit ends with one finishFailed that is out of date, no finish, nothing busy, and no rule runs on', async (how) => {
    const f = setup(VALUES, ({ form }) => rules(form, how))
    f.submit()
    await until(() => f.events.length > 0 || f.total() > STOP)
    await f.rests()
    expect(f.total()).toBeLessThan(STOP)
    expect(f.events).toEqual([['finishFailed', { values: VALUES, errorFields: [], outOfDate: true }]])
    expect(f.causes).toEqual([LIMIT])
    expect(f.busy()).toBe(0)
  })

  it.each(HOWS)('%s: a validate() of the page is answered, as out of date, and no rule runs on', async (how) => {
    const f = setup(VALUES, ({ form }) => rules(form, how))
    let answer: unknown
    f.form().validate().then((resolved) => (answer = { resolved }), (rejected) => (answer = rejected))
    await until(() => answer !== undefined || f.total() > STOP)
    await f.rests()
    expect(f.total()).toBeLessThan(STOP)
    expect(answer).toEqual({ values: VALUES, errorFields: [], outOfDate: true })
    expect(f.events).toEqual([])
    expect(f.busy()).toBe(0)
  })
})

describe('IForm: other chains without an end', () => {
  it('a rule that submits the form again each time, after an await: one event in the end', async () => {
    const f = setup(VALUES, ({ submit }) => ({ a: async () => (await null, submit()) }))
    f.submit()
    await until(() => f.events.length > 0 || f.total() > STOP)
    await f.rests()
    expect(f.total()).toBeLessThan(STOP)
    expect(f.events).toEqual([['finishFailed', { values: VALUES, errorFields: [], outOfDate: true }]])
    expect(f.causes.at(-1)).toBe(LIMIT)
    expect(new Set(f.causes.slice(0, -1))).toEqual(new Set(['superseded']))
    expect(f.busy()).toBe(0)
  })

  it('a rule that submits the form again each time, at once: one event', async () => {
    const f = setup(VALUES, ({ submit }) => ({ a: () => (submit(), true) }))
    f.submit()
    await f.rests()
    expect(f.total()).toBeLessThan(STOP)
    expect(f.events).toEqual([['finishFailed', { values: VALUES, errorFields: [], outOfDate: true }]])
  })

  it('a rule that writes a new value each time and validates it only every second time: the submit is given up', async () => {
    let runs = 0
    const f = setup(VALUES, ({ form, model }) => ({
      a: async () => {
        await null
        model.b++
        if (++runs % 2) void form().validate(['b']).catch(() => {})
      },
    }))
    f.submit()
    await until(() => f.events.length > 0)
    await f.rests()
    expect(f.total()).toBeLessThan(STOP)
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [], outOfDate: true }]])
    expect(f.causes).toEqual([LIMIT])
  })

  it('two rules that write a new value each time and validate each other, without a submit: the page is answered', async () => {
    const f = setup(VALUES, ({ form, model }) => ({
      a: async () => (await null, model.b++, void form().validate(['b']).catch(() => {})),
      b: async () => (await null, model.a++, void form().validate(['a']).catch(() => {})),
    }))
    const call = f.form().validate()
    await f.rests()
    expect(f.total()).toBeLessThan(STOP)
    await expect(call).rejects.toMatchObject({ errorFields: [], outOfDate: true })
    expect(f.busy()).toBe(0)
  })
})

describe('IForm: validation between fields that ends by itself', () => {
  const differs = (model: Values) => model.password === model.confirm || new Error('Differs')
  /** Two rules that check each other once: a call that comes from the other rule does not call back. */
  function pair(how: How, values: Values) {
    let inner = false
    return setup(values, ({ form, model }) => {
      const rule = (other: string): Validator => async () => {
        const first = !inner
        if (how !== 'at once') await null
        if (first && !inner) {
          inner = true
          await form().validate([other]).catch(() => {})
          inner = false
        }
        const answer = differs(model)
        if (answer !== true) throw answer
      }
      return { password: rule('confirm'), confirm: rule('password') }
    })
  }

  it.each(HOWS)('the rule of confirm validates password once, %s: messages and events as usual', async (how) => {
    const f = setup({ password: 'x', confirm: 'y' }, ({ form, model }) => ({
      password: (_, value) => value !== 'weak' || new Error('Too weak'),
      confirm: async (rule, value) => {
        await calls(form, how, ['password'])(rule, value)
        if (value !== model.password) throw new Error('Differs')
      },
    }))
    f.submit()
    await settle()
    expect(f.events).toEqual([['finishFailed', { values: { password: 'x', confirm: 'y' }, errorFields: [{ name: ['confirm'], errors: ['Differs'], warnings: [] }], outOfDate: false }]])
    expect(f.shown()).toEqual([['success', ''], ['error', 'Differs']])
    Object.assign(f.model, { password: 'weak', confirm: 'weak' })
    f.submit()
    await settle()
    expect(f.shown()).toEqual([['error', 'Too weak'], ['success', '']])
    Object.assign(f.model, { password: 'z', confirm: 'z' })
    f.submit()
    await settle()
    expect(f.events.at(-1)).toEqual(['finish', { password: 'z', confirm: 'z' }])
    expect(f.events).toHaveLength(3)
    expect(f.causes).toEqual([])
    expect(warn).not.toHaveBeenCalled()
  })

  it.each(HOWS)('a pair that checks each other once, %s: both show their message, then finish', async (how) => {
    const f = pair(how, { password: 'x', confirm: 'y' })
    f.submit()
    await settle()
    expect(f.events).toHaveLength(1)
    expect(f.events[0]).toMatchObject(['finishFailed', { errorFields: [{ name: ['password'], errors: ['Differs'] }, { name: ['confirm'], errors: ['Differs'] }], outOfDate: false }])
    expect(f.shown()).toEqual([['error', 'Differs'], ['error', 'Differs']])
    f.model.confirm = 'x'
    f.submit()
    await settle()
    expect(f.events[1]).toEqual(['finish', { password: 'x', confirm: 'x' }])
    expect(f.shown()).toEqual([['success', ''], ['success', '']])
    expect(warn).not.toHaveBeenCalled()
  })

  it('a chain through 40 fields, each validating the next one: finish', async () => {
    const names = Array.from({ length: 40 }, (_, i) => `f${i}`)
    for (const how of HOWS) {
      const f = setup(Object.fromEntries(names.map((name) => [name, 1])), ({ form }) =>
        Object.fromEntries(names.map((name, i) => [name, names[i + 1] ? calls(form, how, [names[i + 1]!]) : () => true])))
      f.submit()
      await until(() => f.events.length > 0)
      expect(f.events.map(([name]) => name), how).toEqual(['finish'])
      f.w.unmount()
      wrappers.length = 0
      document.body.innerHTML = ''
    }
    expect(warn).not.toHaveBeenCalled()
  })

  it('a page that validates the same values 40 times while a check waits is not a loop', async () => {
    const answers: Array<() => void> = []
    const f = setup(VALUES, () => ({ a: () => new Promise<void>((resolve) => answers.push(resolve)) }))
    f.submit()
    for (let i = 0; i < 40; i++) f.form().validate(i % 2 ? ['a'] : undefined).catch(() => {})
    answers.forEach((answer) => answer())
    await settle()
    expect(f.events).toEqual([['finish', VALUES]])
  })

  it('a page that validates 300 times, one after the other: each call starts a new chain', async () => {
    const f = setup(VALUES, () => ({ a: () => true }))
    for (let i = 0; i < 300; i++) await expect(f.form().validate()).resolves.toEqual(VALUES)
  })

  it('a form without rules has no chain at all, also when it is validated 300 times at once', async () => {
    const f = setup(VALUES, () => ({}))
    const all = Array.from({ length: 300 }, () => f.form().validate().then(() => 'passed', (info) => info.outOfDate))
    expect((await Promise.all(all)).at(-1)).toBe('passed')
  })
})

describe('IForm: many fields that validate one shared field are not a cycle', () => {
  const named = (count: number) => Array.from({ length: count }, (_, i) => `f${i}`)

  describe.each([10, 120, 500])('%s fields', (count) => {
    it.each(HOWS)('%s: finish, also for the next submit', async (how) => {
      const names = named(count)
      const f = setup(Object.fromEntries([...names, 'total'].map((name) => [name, 1])), ({ form }) => ({ ...Object.fromEntries(names.map((name) => [name, calls(form, how, ['total'])])), total: () => true }))
      for (let i = 1; i <= 2; i++) {
        f.submit()
        await until(() => f.events.length === i)
        expect(f.events.map(([name]) => name)).toEqual(Array(i).fill('finish'))
      }
      expect(f.causes).toEqual([])
      expect(warn).not.toHaveBeenCalled()
    }, 30_000)
  })

  it('two rules of each field that validate the shared one, which validates one more: finish', async () => {
    const names = named(120)
    const f = setup(Object.fromEntries([...names, 'total', 'grand'].map((name) => [name, 1])), ({ form }) => ({
      ...Object.fromEntries(names.map((name) => [name, async () => {
        await null
        for (let i = 0; i < 2; i++) void form().validate(['total']).catch(() => {})
      }])),
      total: calls(form, 'after an await', ['grand']),
    }))
    f.submit()
    await until(() => f.events.length > 0)
    expect(f.events.map(([name]) => name)).toEqual(['finish'])
  })

  it('a chain through 120 fields at once: finish', async () => {
    const names = named(120)
    const f = setup(Object.fromEntries(names.map((name) => [name, 1])), ({ form }) =>
      Object.fromEntries(names.map((name, i) => [name, names[i + 1] ? calls(form, 'at once', [names[i + 1]!]) : () => true])))
    f.submit()
    await until(() => f.events.length > 0)
    expect(f.events.map(([name]) => name)).toEqual(['finish'])
  }, 30_000)

  it.each(HOWS)('two rules among 120 others that validate each other, %s, are still stopped', async (how) => {
    const f = setup(Object.fromEntries([...named(120), 'a', 'b'].map((name) => [name, 1])), ({ form }) => ({
      ...Object.fromEntries(named(120).map((name) => [name, () => new Promise((resolve) => setTimeout(resolve, 5))])),
      a: calls(form, how, ['b']),
      b: calls(form, how, ['a']),
    }))
    f.submit()
    await until(() => f.events.length > 0 || f.total() > 2 * STOP)
    await f.rests()
    expect(f.events).toMatchObject([['finishFailed', { errorFields: [], outOfDate: true }]])
    expect(f.causes).toEqual([LIMIT])
    expect(f.busy()).toBe(0)
  }, 30_000)

  it('130 calls of the page, one after the other, while the check of another field hangs: all are answered', async () => {
    const f = setup({ a: 1, b: 1 }, () => ({ a: () => new Promise(() => {}), b: () => true }))
    f.form().validate(['a']).catch(() => {})
    for (let i = 0; i < 130; i++) await expect(f.form().validate(['b'])).resolves.toEqual({ b: 1 })
  })
})

describe('IForm: how far a chain goes before it is stopped', () => {
  const named = (count: number) => Array.from({ length: count }, (_, i) => `f${i}`)
  const ones = (names: string[]) => Object.fromEntries(names.map((name) => [name, 1]))

  it('the calls of a round that has ended do not count in the next one: 10 rounds of 120 calls end in finish', async () => {
    const f = setup({ a: 1, b: 0 }, ({ form, model }) => ({
      a: async () => {
        for (let i = 0; i < 120; i++) await form().validate(['b']).catch(() => {})
        if (model.b < 10) model.b++
      },
      b: () => true,
    }))
    f.submit()
    await until(() => f.events.length > 0)
    expect(f.events).toEqual([['finish', { a: 1, b: 10 }]])
  }, 30_000)

  it('a call that brings a new value checks the whole submit again, so 1000 of them are the end also in a form of 40 fields', async () => {
    const f = setup(ones([...named(39), 'a']), ({ form, model }) => ({ f0: () => true, a: async () => (await null, model.f0++, void form().validate(['f0']).catch(() => {})) }))
    f.submit()
    await until(() => f.events.length > 0)
    await f.rests()
    expect(f.causes).toEqual([LIMIT])
    expect(f.runs.a).toBeLessThanOrEqual(1001)
  }, 30_000)

  it('rules that validate half of the form, themselves among it: about as many rules run as when they validate all of it', async () => {
    const names = named(40)
    const half = names.slice(0, 20)
    const f = setup(ones(names), ({ form }) => Object.fromEntries(half.map((name) => [name, calls(form, 'after an await', half)])))
    f.submit()
    await until(() => f.events.length > 0)
    await f.rests()
    expect(f.causes).toEqual([LIMIT])
    expect(f.total()).toBeLessThan(3000)
  })

  it('a reset of another field each time does not make the count start again', async () => {
    const f = setup(VALUES, ({ form }) => ({ a: async () => (await null, form().resetFields(['b']), void form().validate(['a']).catch(() => {})) }))
    f.form().validate(['a']).catch(() => {})
    await f.rests()
    expect(f.total()).toBeLessThan(200)
  })
})

describe('IForm: a rule that resets a field and validates each time it runs ends', () => {
  it.each([['another field', ['b']], ['its own field', ['a']], ['every field', undefined]])('%s', async (_, names) => {
    const f = setup(VALUES, ({ form }) => ({ a: async () => (await null, form().resetFields(names), void form().validate(['a']).catch(() => {})) }))
    f.form().validate(['a']).catch(() => {})
    await f.rests()
    expect(f.total()).toBeLessThan(STOP)
    expect(f.busy()).toBe(0)
  })
})

describe('IForm: a chain that ended leaves nothing behind', () => {
  /** Two rules that call each other while `looping`, after a turn of the event loop. */
  const switchable = () => {
    const state = { looping: true }
    const f = setup(VALUES, ({ form }) => {
      const to = (name: string): Validator => async () => (await new Promise((r) => setImmediate(r)), state.looping && void form().validate([name]).catch(() => {}))
      return { a: to('b'), b: to('a') }
    })
    return { ...f, state }
  }

  it('the next submit after the limit is answered as usual, and has the whole limit again', async () => {
    const f = switchable()
    f.submit()
    await f.rests()
    const first = f.total()
    f.submit()
    await f.rests()
    expect(f.total()).toBe(2 * first)
    f.state.looping = false
    f.submit()
    await settle()
    expect(f.events.map(([name]) => name)).toEqual(['finishFailed', 'finishFailed', 'finish'])
    await expect(f.form().validate()).resolves.toEqual(VALUES)
  })

  it('the next submit is answered also when a check of the ended chain never answers', async () => {
    let held = true
    const f = setup(VALUES, ({ form }) => ({ a: calls(form, 'after an await', ['b']), b: calls(form, 'after an await', ['a']), c: () => (held ? new Promise(() => {}) : true) }))
    f.submit()
    await until(() => f.events.length > 0)
    expect(f.busy()).toBe(0)
    held = false
    f.submit()
    await until(() => f.events.length > 1)
    expect(f.events.map(([, info]) => info.outOfDate)).toEqual([true, true])
    expect(f.busy()).toBe(0)
  })

  it('a check of the chain never answers: validate() is answered all the same and nothing is busy; more calls are refused until a reset', async () => {
    let held = true
    const f = setup(VALUES, ({ form }) => ({ a: calls(form, 'after an await', ['b']), b: calls(form, 'after an await', ['a']), c: () => (held ? new Promise(() => {}) : true) }))
    const outOfDate = { values: VALUES, errorFields: [], outOfDate: true }
    await expect(Promise.race([f.form().validate(), f.rests().then(() => settle()).then(() => 'still waits')])).rejects.toEqual(outOfDate)
    await f.rests()
    expect(f.busy()).toBe(0)
    const ended = f.total()
    await expect(f.form().validate()).rejects.toEqual(outOfDate)
    expect(f.total(), 'a refused call starts no rule').toBe(ended)
    f.form().resetFields()
    held = false
    await expect(f.form().validate(['c'])).resolves.toEqual({ c: 1 })
  })

  it('rules that validate at once: the calls around the one that reached the limit start no more rules', async () => {
    const f = setup(VALUES, ({ form }) => ({ a: calls(form, 'at once'), b: () => true, c: () => true }))
    f.form().validate().catch(() => {})
    await f.rests()
    // The 100th call is the one that is refused.
    expect(f.runs).toEqual({ a: 99, b: 0, c: 0 })
  })

  it.each(['a reset', 'an unmount'])('%s in the middle of the chain: no event, the chain ends, nothing is busy', async (how) => {
    const f = switchable()
    f.submit()
    await until(() => f.total() > 5)
    expect(f.busy()).toBeGreaterThan(0)
    if (how === 'a reset') f.form().resetFields()
    else f.w.unmount()
    await f.rests()
    expect(f.total()).toBeLessThan(STOP)
    expect(f.events).toEqual([])
    expect(f.causes).toEqual(['cancelled'])
    expect(f.busy()).toBe(0)
    if (how === 'an unmount') return
    f.state.looping = false
    f.submit()
    await settle()
    expect(f.events).toEqual([['finish', VALUES]])
  })

  it.each(['a reset', 'a reset of its field', 'an unmount'])('%s answers a validate() of the page whose rule never answers: out of date', async (how) => {
    const f = setup(VALUES, () => ({ a: () => new Promise(() => {}) }))
    const call = f.form().validate(['a'])
    await settle()
    if (how === 'an unmount') f.w.unmount()
    else f.form().resetFields(how === 'a reset' ? undefined : ['a'])
    await expect(Promise.race([call, settle().then(() => 'still waits')])).rejects.toEqual({ values: { a: 1 }, errorFields: [], outOfDate: true })
  })

  it('a reset of another field leaves the validate() of the page alone', async () => {
    let answer = () => {}
    const f = setup(VALUES, () => ({ a: () => new Promise<void>((resolve) => (answer = resolve)) }))
    const call = f.form().validate(['a'])
    f.form().resetFields(['b'])
    answer()
    await expect(call).resolves.toEqual({ a: 1 })
  })
})

describe('IForm: the development message for a chain without an end', () => {
  const loop = () => setup({ ...VALUES, other: 1 }, ({ form }) => ({ a: calls(form, 'after an await', ['b']), b: calls(form, 'after an await', ['a']), other: () => true }))

  it('names the fields of the cycle, once', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const f = loop()
    f.submit()
    await f.rests()
    expect(warn).toHaveBeenCalledTimes(1)
    const message = String(warn.mock.calls[0]![0])
    expect(message).toContain('[ispa-element] IForm')
    expect(message).toContain('"a", "b"')
    expect(message).not.toContain('"other"')
  })

  it('names the field that a rule writes anew in every round, when no rule calls validate()', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const f = setup(VALUES, ({ model }) => ({ a: async () => (await null, void model.b++) }))
    f.submit()
    await until(() => f.events.length > 0)
    await f.rests()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]![0])).toContain('again and again for: "b".')
  })

  it('comes once, also when many rules still wait and call again after the chain was stopped', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const f = setup(VALUES, ({ form }) => ({ a: calls(form, 'after an await'), b: calls(form, 'after an await'), c: calls(form, 'after an await') }))
    f.submit()
    await f.rests()
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it.each(['production', 'test'])('says nothing when NODE_ENV is %s', async (mode) => {
    vi.stubEnv('NODE_ENV', mode)
    const f = loop()
    f.submit()
    await f.rests()
    expect(f.events).toHaveLength(1)
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([['production', false], ['development', true]])('a %s bundle of a page contains it: %s', async (mode, there) => {
    // The bundler has timers of its own.
    vi.useRealTimers()
    const result = await build({
      configFile: false, logLevel: 'silent', mode,
      plugins: [vue()],
      define: { 'process.env.NODE_ENV': JSON.stringify(mode) },
      build: {
        write: false, minify: false,
        rollupOptions: { input: path.resolve(import.meta.dirname, '../src/components/i-form.vue'), external: [/^vue/, /^@ispa-tech/], preserveEntrySignatures: 'strict' },
      },
    })
    const { output } = (Array.isArray(result) ? result[0] : result) as { output: Array<{ code?: string }> }
    const code = output.map((chunk) => chunk.code ?? '').join('')
    expect(code).toContain('finishFailed')
    expect(code.includes('console.warn')).toBe(there)
  })
})
