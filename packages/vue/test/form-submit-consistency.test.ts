import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { customRef, reactive, ref } from 'vue'
import { IForm, IFormItem } from '../src/index.ts'

// A rule that writes a field and does not call `validate()`. `finish` only has values that every rule judged together.

type Values = Record<string, any>
type Tools = { model: Values }
type Validator = (rule: unknown, value: any) => unknown
type Rules = Validator | Validator[]

const STOP = 1000
const wrappers: Array<{ unmount(): void }> = []
// The time of the rules and of the form goes on only when a test says so, so no result depends on how busy the machine is, and the rests that a
// late round waits for cost nothing. The event loop itself stays real.
beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] }))
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
  vi.useRealTimers()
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

/** A form with one field for each value, in this order. A field with several rules runs them one after the other. */
function setup(model: Values, validators: (tools: Tools) => Record<string, Rules>) {
  const form = ref<{ resetFields(): void }>()
  const events: Array<[string, any]> = []
  const seen: Record<string, unknown[]> = {}
  const own = validators({ model })
  const fields = Object.keys(model).map((name) => {
    seen[name] = []
    const rules = ([] as Validator[]).concat(own[name] ?? []).map((validator, i) => ({
      validator: (rule: unknown, value: unknown) => {
        if (i === 0) seen[name]!.push(JSON.parse(JSON.stringify(value)))
        return seen[name]!.length > STOP || validator(rule, value)
      },
    }))
    return { name, rules: rules.length ? rules : undefined, first: rules.length > 1 }
  })
  wrappers.push(
    mount(
      {
        components: { IForm, IFormItem },
        setup: () => ({ model, form, fields, log: (name: string, payload: unknown) => events.push([name, JSON.parse(JSON.stringify(payload))]) }),
        template: `<IForm ref="form" :model="model" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
          <IFormItem v-for="field in fields" :key="field.name" :label="field.name" :name="field.name" :rules="field.rules" :validate-first="field.first"><span /></IFormItem>
        </IForm>`,
      },
      { attachTo: document.body },
    ),
  )
  return {
    model, events, seen,
    form: () => form.value!,
    submit: async () => {
      document.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }))
      await settle()
    },
    busy: () => document.querySelectorAll('[data-status="validating"]').length,
  }
}
const refused = (values: Values, name: string, error: string) => ['finishFailed', { values, errorFields: [{ name: [name], errors: [error], warnings: [] }], outOfDate: false }]

const WHEN = ['at once', 'after an await', 'after a request']
/** A rule that does this once the time has come, and then answers. */
const writes = (when: string, write: (value: any) => void): Validator =>
  when === 'at once'
    ? (_, value) => (write(value), true)
    : async (_, value) => {
        await (when === 'after an await' ? null : new Promise((r) => setTimeout(r, 1)))
        write(value)
      }
const same = (model: Values): Validator => (_, value) => value === model.password || new Error('Differs')

describe.each(WHEN)('IForm: a rule writes another field without validate(), %s', (when) => {
  it('a field that was judged before it: its rule judges the new pair and refuses it', async () => {
    const f = setup(reactive<Values>({ confirm: 'x', password: 'x', kind: 'reset' }), ({ model }) => ({ confirm: same(model), kind: writes(when, () => (model.password = 'y')) }))
    await f.submit()
    await settle()
    expect(f.events).toEqual([refused({ confirm: 'x', password: 'y', kind: 'reset' }, 'confirm', 'Differs')])
    expect(f.busy()).toBe(0)
  })

  it('a field with a rule of its own: finish has the new value, and the rule has seen it', async () => {
    const f = setup(reactive<Values>({ city: 'Hue', country: 'FR' }), ({ model }) => ({ city: () => true, country: writes(when, (value) => value === 'FR' && (model.city = 'Paris')) }))
    await f.submit()
    await settle()
    expect(f.seen).toEqual({ city: ['Hue', 'Paris'], country: ['FR', 'FR'] })
    expect(f.events).toEqual([['finish', { city: 'Paris', country: 'FR' }]])
  })

  it('a list, changed in place: the same', async () => {
    const f = setup(reactive<Values>({ tags: ['a'], kind: 1 }), ({ model }) => ({ tags: (_, value) => value.length < 2 || new Error('Too many'), kind: writes(when, () => model.tags.length < 2 && model.tags.push('b')) }))
    await f.submit()
    await settle()
    expect(f.events).toEqual([refused({ tags: ['a', 'b'], kind: 1 }, 'tags', 'Too many')])
  })

  it('the value that is there already: nothing is checked again', async () => {
    const f = setup(reactive<Values>({ city: 'Hue', kind: 1 }), ({ model }) => ({ city: () => true, kind: writes(when, () => (model.city = 'Hue')) }))
    await f.submit()
    await settle()
    expect(f.seen).toEqual({ city: ['Hue'], kind: [1] })
    expect(f.events).toEqual([['finish', { city: 'Hue', kind: 1 }]])
  })

  it('twenty rules that each write the next field: every field is checked twice, not once more for each write', async () => {
    const names = Array.from({ length: 20 }, (_, i) => `f${i}`)
    const f = setup(reactive<Values>(Object.fromEntries(names.map((name) => [name, 0]))), ({ model }) =>
      Object.fromEntries(names.map((name, i) => [name, writes(when, () => names[i + 1] && (model[names[i + 1]!] = 1))])))
    await f.submit()
    await until(() => f.events.length > 0)
    expect(names.map((name) => f.seen[name]!.length)).toEqual(names.map(() => 2))
    expect(f.events).toEqual([['finish', Object.fromEntries(names.map((name, i) => [name, i ? 1 : 0]))]])
  })

  it('a new value each time: the submit is given up, once', async () => {
    const f = setup(reactive<Values>({ stamp: 0, kind: 1 }), ({ model }) => ({ stamp: () => true, kind: writes(when, () => model.stamp++) }))
    await f.submit()
    await until(() => f.events.length > 0)
    expect(f.seen.kind!.length).toBeLessThan(200)
    expect(f.events).toHaveLength(1)
    expect(f.events[0]).toMatchObject(['finishFailed', { errorFields: [], outOfDate: true }])
    expect(f.busy()).toBe(0)
  })
})

describe('IForm: other ways a value changes while a submit is checked', () => {
  it('a rule that corrects its own field at once: finish has the corrected value, and the rule has seen it', async () => {
    const f = setup(reactive<Values>({ name: ' An ' }), ({ model }) => ({ name: (_, value) => ((model.name = value.trim()), true) }))
    await f.submit()
    expect(f.seen.name).toEqual([' An ', 'An'])
    expect(f.events).toEqual([['finish', { name: 'An' }]])
  })

  it('a model that is not reactive: a write at once is seen too', async () => {
    const f = setup({ confirm: 'x', password: 'x', kind: 1 }, ({ model }) => ({ confirm: same(model), kind: writes('at once', () => (model.password = 'y')) }))
    await f.submit()
    expect(f.events).toEqual([refused({ confirm: 'x', password: 'y', kind: 1 }, 'confirm', 'Differs')])
  })

  it('a rule that starts late, after another field has changed: the pair it reads is judged as a whole', async () => {
    const answers: Array<() => void> = []
    const f = setup(reactive<Values>({ password: 'x', confirm: 'x' }), ({ model }) => ({ confirm: [() => new Promise<void>((resolve) => answers.push(resolve)), same(model)] }))
    await f.submit()
    f.model.password = 'y'
    await settle()
    answers[0]!()
    await settle()
    expect(f.events, 'the new check has not answered').toEqual([])
    answers[1]!()
    await settle()
    expect(f.events).toEqual([refused({ password: 'y', confirm: 'x' }, 'confirm', 'Differs')])
  })

  it('a write that comes long before the answer of its rule: the new value is judged before finish has it', async () => {
    let answer = () => {}
    const f = setup(reactive<Values>({ city: 'Hue', kind: 1 }), ({ model }) => ({
      city: () => true,
      kind: async () => {
        await null
        model.city = 'Paris'
        await new Promise<void>((resolve) => (answer = resolve))
      },
    }))
    await f.submit()
    answer()
    await settle()
    expect(f.events).toEqual([])
    answer()
    await settle()
    expect(f.seen.city).toEqual(['Hue', 'Paris'])
    expect(f.events).toEqual([['finish', { city: 'Paris', kind: 1 }]])
  })

  it('a model that makes a new object at each read is not a change', async () => {
    class Money {}
    const model = { price: 1, get total() { return new Money() } }
    const f = setup(model, () => ({ price: () => true }))
    await f.submit()
    expect(f.seen.price).toHaveLength(1)
    expect(f.events.map(([name]) => name)).toEqual(['finish'])
  })

  it('a value typed in the turn before the last answer, however soon the answer follows: it is judged too', async () => {
    let answer = () => {}
    const f = setup(reactive<Values>({ city: 'Hue', kind: 1 }), () => ({ city: () => true, kind: () => new Promise<void>((resolve) => (answer = resolve)) }))
    await f.submit()
    // Two messages: turns of the event loop with nothing between them, not even a timer.
    const { port1, port2 } = new MessageChannel()
    const answered = new Promise<void>((resolve) => (port1.onmessage = ({ data }) => (data === 'write' ? void (f.model.city = 'typed') : (answer(), resolve()))))
    port2.postMessage('write')
    port2.postMessage('answer')
    await answered
    await settle()
    port1.close()
    expect(f.events).toEqual([])
    answer()
    await settle()
    expect(f.seen.city).toEqual(['Hue', 'typed'])
    expect(f.events).toEqual([['finish', { city: 'typed', kind: 1 }]])
  })

  it.each(['an answer', 'a reset', 'an unmount'])('nobody follows the writes, neither while the submit waits nor after %s', async (end) => {
    let answer = () => {}
    let reads = 0
    let city = 'Hue'
    const counted = customRef((track, trigger) => ({ get: () => (track(), reads++, city), set: (value: string) => ((city = value), trigger()) }))
    const f = setup(reactive<Values>({ city: counted, kind: 1 }), () => ({ kind: () => new Promise<void>((resolve) => (answer = resolve)) }))
    /** Whether a write is read back at once. */
    const followed = (value: string) => {
      const before = reads
      f.model.city = value
      return reads > before
    }
    await f.submit()
    expect(followed('typed')).toBe(false)
    await settle()
    if (end === 'an answer') {
      answer()
      await settle()
      answer()
    }
    else if (end === 'a reset') f.form().resetFields()
    else wrappers.pop()!.unmount()
    await settle()
    expect(followed('later')).toBe(false)
    expect(f.events).toEqual(end === 'an answer' ? [['finish', { city: 'typed', kind: 1 }]] : [])
  })
})
