import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { reactive, ref } from 'vue'
import { IForm, IFormItem } from '../src/index.ts'

// VALIDATE-2, the owner's decision of 2026-12-28: when a value of the waiting submit has changed and a validation runs, every field of
// the submit is checked again, so `finish` only has values that all rules judged together. Below are its five conditions.

type Values = Record<string, any>
type FormApi = { validate(names?: string[]): Promise<Values>; resetFields(names?: string[]): void }
type Check = { value: unknown; answer: (error?: string) => void }
type Validator = (rule: unknown, value: any) => unknown
type Tools = { form: () => FormApi; model: Values }

const wrappers: Array<{ unmount(): void }> = []
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})
const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await flushPromises()
    await new Promise((r) => setTimeout(r, 0))
  }
}
const finish = (values: Values) => ['finish', values]
const refused = (values: Values, ...fields: Array<[string, string]>) =>
  ['finishFailed', { values, errorFields: fields.map(([name, error]) => ({ name: [name], errors: [error], warnings: [] })), outOfDate: false }]

/** A form with one field for each value. A field checks with its validator, has no rules for `null`, and else waits for `answer`. */
function setup(initial: Values, validators: (tools: Tools) => Record<string, Validator | null> = () => ({})) {
  const model = reactive<Values>({ ...initial })
  const form = ref<FormApi>()
  const events: unknown[] = []
  const checks: Record<string, Check[]> = {}
  const own = validators({ form: () => form.value!, model })
  const fields = Object.keys(initial).map((name) => {
    checks[name] = []
    const held: Validator = (_, value) => new Promise<void>((resolve, reject) => checks[name]!.push({ value, answer: (error) => (error ? reject(error) : resolve()) }))
    const validator = own[name] === undefined ? held : own[name]
    return { name, rules: validator ? [{ validator }] : undefined }
  })
  const w = mount(
    {
      components: { IForm, IFormItem },
      setup: () => ({ model, form, fields, log: (name: string, payload: unknown) => events.push([name, JSON.parse(JSON.stringify(payload))]) }),
      template: `<IForm ref="form" :model="model" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
        <IFormItem v-for="field in fields" :key="field.name" :label="field.name" :name="field.name" :rules="field.rules"><span /></IFormItem>
      </IForm>`,
    },
    { attachTo: document.body },
  )
  wrappers.push(w)
  return {
    w, model, events, checks,
    form: () => form.value!,
    submit: async () => {
      document.querySelector('form')!.requestSubmit()
      await settle()
    },
    async answer(index: number, error?: string, ...names: string[]) {
      for (const name of names.length ? names : Object.keys(checks)) checks[name]![index]?.answer(error)
      await settle()
    },
    seen: (name: string) => checks[name]!.map((check) => check.value),
    shown: () => [...document.querySelectorAll('.i-form-item')].map((el) => [el.getAttribute('data-status'), el.querySelector('[data-part="help"]')?.textContent ?? '']),
  }
}

describe('IForm: a value of the waiting submit changed and a validation runs', () => {
  const pair = () => setup({ password: 'x', confirm: 'x', slow: 's' }, ({ model }) => ({
    password: () => true,
    confirm: (_, value) => value === model.password || new Error('Differs'),
  }))

  it('only the validated field changed: the rule of the other one judges the new pair and refuses it', async () => {
    const f = pair()
    await f.submit()
    f.model.password = 'y'
    await expect(f.form().validate(['password'])).resolves.toEqual({ password: 'y' })
    await f.answer(0)
    await f.answer(1)
    expect(f.events).toEqual([refused({ password: 'y', confirm: 'x', slow: 's' }, ['confirm', 'Differs'])])
    expect(f.shown()[1]).toEqual(['error', 'Differs'])
  })

  it('a field without rules changed: the fields that did not are checked again', async () => {
    const f = setup({ country: 'VN', city: 'Hue', zip: '1' }, ({ model }) => ({ country: null, city: () => model.country === 'VN' || new Error('Not there') }))
    await f.submit()
    f.model.country = 'FR'
    const call = f.form().validate(['zip'])
    await f.answer(0)
    await f.answer(1)
    await expect(call).resolves.toEqual({ zip: '1' })
    // The country is compared when all have answered; the zip is then checked once more, with every other field.
    expect(f.events).toEqual([])
    await f.answer(2)
    expect(f.events).toEqual([refused({ country: 'FR', city: 'Hue', zip: '1' }, ['city', 'Not there'])])
  })

  it('every field with rules is checked once more, in the order of the form, with the values of now', async () => {
    const f = setup({ a: 1, b: 1, c: 1 })
    await f.submit()
    Object.assign(f.model, { b: 2 })
    void f.form().validate(['b'])
    expect([f.seen('a'), f.seen('b'), f.seen('c')]).toEqual([[1, 1], [1, 2], [1, 1]])
    await f.answer(1, 'No')
    expect(f.events).toEqual([refused({ a: 1, b: 2, c: 1 }, ['a', 'No'], ['b', 'No'], ['c', 'No'])])
  })
})

describe('IForm: condition 1 and 2, the answers of a round that was replaced', () => {
  const VALUES = { a: 1, b: 1 }
  const NOW = { a: 2, b: 1 }
  async function changed() {
    const f = setup(VALUES)
    await f.submit()
    f.model.a = 2
    f.form().validate(['a']).catch(() => {})
    return f
  }
  const BUSY = [['validating', ''], ['validating', '']]
  const PASSED = [['success', ''], ['success', '']]

  it.each([undefined, 'Old'])('come first (%s): no event, no message, still busy; then the new ones answer', async (error) => {
    const f = await changed()
    await f.answer(0, error)
    expect(f.events).toEqual([])
    expect(f.shown()).toEqual(BUSY)
    await f.answer(1)
    expect(f.events).toEqual([finish(NOW)])
    expect(f.shown()).toEqual(PASSED)
    expect(f.model).toEqual(NOW)
  })

  it('come last, refused: the event, the messages and the values stay those of the new round', async () => {
    const f = await changed()
    await f.answer(1)
    await f.answer(0, 'Old')
    expect(f.events).toEqual([finish(NOW)])
    expect(f.shown()).toEqual(PASSED)
    expect(f.model).toEqual(NOW)
  })

  it('come in between, passed, and the new round is refused: one finishFailed', async () => {
    const f = await changed()
    await f.answer(1, 'New', 'b')
    await f.answer(0)
    expect(f.events).toEqual([])
    await f.answer(1, undefined, 'a')
    expect(f.events).toEqual([refused(NOW, ['b', 'New'])])
    expect(f.shown()).toEqual([['success', ''], ['error', 'New']])
  })

  it('a change during the extra checks replaces them too: only the last round is answered', async () => {
    const f = await changed()
    f.model.a = 3
    f.form().validate(['a']).catch(() => {})
    await f.answer(0)
    await f.answer(1)
    expect(f.events).toEqual([])
    await f.answer(2)
    expect(f.events).toEqual([finish({ a: 3, b: 1 })])
  })
})

describe('IForm: condition 3, outOfDate', () => {
  it('the extra checks do not make the call that caused them out of date, nor give it their errors; an older call is', async () => {
    const f = setup({ a: 1, b: 1 })
    await f.submit()
    const older = f.form().validate(['b'])
    f.model.a = 2
    const newer = f.form().validate(['a'])
    await f.answer(0)
    await f.answer(1)
    await f.answer(2, 'No', 'b')
    await expect(older).rejects.toEqual({ values: { b: 1 }, errorFields: [], outOfDate: true })
    await expect(newer).resolves.toEqual({ a: 2 })
    expect(f.events).toEqual([refused({ a: 2, b: 1 }, ['b', 'No'])])
  })

  it('a page that validates a new value each time, 150 times while one submit waits, is not taken for a rule that never ends', async () => {
    const f = setup({ a: 0, b: 1 })
    await f.submit()
    for (let i = 1; i <= 150; i++) {
      f.model.a = i
      f.form().validate(['a']).catch(() => {})
    }
    expect(f.events).toEqual([])
    await f.answer(f.checks.a!.length - 1, undefined, 'a')
    await f.answer(f.checks.b!.length - 1, undefined, 'b')
    expect(f.seen('b')).toHaveLength(151)
    expect(f.events).toEqual([finish({ a: 150, b: 1 })])
  })
})

describe('IForm: condition 4, a rule that validates or writes ends', () => {
  // A rule stops by itself after this many runs, far above what the form allows, so that a form without a limit fails and does not hang.
  const STOP = 3000
  const until = async (done: () => boolean) => {
    for (let i = 0; i < 300 && !done(); i++) await settle()
  }

  it.each(['at once', 'after an await'])('a rule that calls validate() for another field, %s: it runs once for each round', async (when) => {
    let runs = 0
    const f = setup({ a: 1, b: 1, slow: 1 }, ({ form }) => ({
      a: async () => {
        if (++runs > STOP) return
        if (when === 'after an await') await null
        void form().validate(['b'])
      },
      b: () => true,
    }))
    await f.submit()
    f.model.b = 2
    f.form().validate(['b']).catch(() => {})
    await settle()
    expect(runs).toBe(2)
    await f.answer(0)
    await f.answer(1)
    expect(f.events).toEqual([finish({ a: 1, b: 2, slow: 1 })])
  })

  it.each(['at once', 'after an await'])('a rule that writes the same value to another field each time and validates it, %s: finish', async (when) => {
    let runs = 0
    const f = setup({ city: 'Hue', country: 'VN', slow: 1 }, ({ form, model }) => ({
      city: () => true,
      country: async (_, value) => {
        if (++runs > STOP) return
        if (when === 'after an await') await null
        if (value === 'FR') model.city = ''
        void form().validate(['city'])
      },
    }))
    await f.submit()
    f.model.country = 'FR'
    f.form().validate(['country']).catch(() => {})
    await settle()
    // The submit, the new country, and the city that the rule emptied.
    expect(runs).toBe(3)
    await f.answer(f.checks.slow!.length - 1)
    expect(f.events).toEqual([finish({ city: '', country: 'FR', slow: 1 })])
  })

  it('a rule that writes a field after it and validates it, at the submit itself: a rule before it judges the new pair too', async () => {
    let runs = 0
    let passwords = 0
    const f = setup({ confirm: 'x', kind: 'reset', password: 'x' }, ({ form, model }) => ({
      confirm: (_, value) => value === model.password || new Error('Differs'),
      kind: () => {
        if (++runs > STOP) return true
        model.password = 'y'
        void form().validate(['password'])
        return true
      },
      password: () => (passwords++, true),
    }))
    await f.submit()
    expect(runs).toBe(2)
    // One check for the call of the rule and one for the newer round; the round that the rule interrupted starts nothing more.
    expect(passwords).toBe(2)
    expect(f.events).toEqual([refused({ confirm: 'x', kind: 'reset', password: 'y' }, ['confirm', 'Differs'])])
  })

  it.each([
    ['before it, at once', { stamp: 0, a: 1, slow: 1 }],
    ['after it, at once', { a: 1, stamp: 0, slow: 1 }],
    ['before it, after an await', { stamp: 0, a: 1, slow: 1 }],
  ])('a rule that writes a new value each time to a field %s, and validates it: the submit is given up, once', async (when, values) => {
    let runs = 0
    const f = setup(values, ({ form, model }) => ({
      stamp: () => true,
      a: async () => {
        if (++runs > STOP) return
        if (when.endsWith('after an await')) await null
        model.stamp++
        void form().validate(['stamp'])
      },
    }))
    await f.submit()
    await until(() => f.events.length > 0)
    expect(runs).toBeLessThan(STOP)
    expect(f.events).toHaveLength(1)
    expect(f.events[0]).toMatchObject(['finishFailed', { errorFields: [], outOfDate: true }])
    const ended = runs
    await f.answer(0)
    await f.answer(f.checks.slow!.length - 1)
    expect(runs, 'nothing goes on after the submit has ended').toBe(ended)
    expect(f.events).toHaveLength(1)
    expect(f.shown().map(([status]) => status)).not.toContain('validating')
  })
})

describe('IForm: condition 5, one answer for one submit', () => {
  async function rechecking() {
    const f = setup({ a: 1, b: 1 })
    await f.submit()
    f.model.a = 2
    f.form().validate(['a']).catch(() => {})
    return f
  }

  it.each([undefined, 'Old'])('a newer submit during the extra checks: one event, for the newer one (late answers of the older: %s)', async (error) => {
    const f = await rechecking()
    f.model.a = 3
    await f.submit()
    await f.answer(0, error)
    await f.answer(1, error)
    expect(f.events).toEqual([])
    await f.answer(2)
    expect(f.events).toEqual([finish({ a: 3, b: 1 })])
    f.form().validate().catch(() => {})
    await f.answer(3)
    expect(f.events).toHaveLength(1)
  })

  it.each(['reset', 'unmount'])('a %s during the extra checks: no event, nothing busy', async (how) => {
    const f = await rechecking()
    if (how === 'reset') f.form().resetFields()
    else f.w.unmount()
    await f.answer(0)
    await f.answer(1, 'Late')
    expect(f.events).toEqual([])
    expect(f.shown()).toEqual(how === 'reset' ? [[null, ''], [null, '']] : [])
  })

  it('a rule that submits again during the extra checks: one event, for the newer submit', async () => {
    let again = false
    const f = setup({ a: 1, b: 1, slow: 1 }, () => ({
      a: (_, value) => {
        if (value !== 2 || again) return true
        again = true
        document.querySelector('form')!.requestSubmit()
        return true
      },
      b: () => true,
    }))
    await f.submit()
    f.model.a = 2
    f.form().validate(['a']).catch(() => {})
    for (let i = 0; i < 3; i++) await f.answer(i)
    expect(f.events).toEqual([finish({ a: 2, b: 1, slow: 1 })])
    expect(f.checks.slow, 'the older submit starts no more checks').toHaveLength(2)
  })
})
