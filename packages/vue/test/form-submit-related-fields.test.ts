import type { FormRule, NamePath } from '@ispa-tech/element-core'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
import { IForm, IFormItem } from '../src/index.ts'

// VALIDATE-2: a `validate()` of some fields while a submit waits. `finish` must not pair a value that was checked at the submit with one
// that was checked later, when the rule of one field reads the other.

type Values = Record<string, any>
type FormApi = { validate(names?: NamePath[]): Promise<Values> }
type Field = { name: NamePath; rules?: FormRule[] }
type Tools = { form: () => FormApi; model: Values }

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

/** A form with these fields and a last one, `slow`, whose check waits for `answer`: it keeps the submit waiting. */
function setup(initial: Values, fieldsOf: (tools: Tools) => Field[]) {
  const model = reactive<Values>({ ...initial, slow: 's' })
  const form = ref<FormApi>()
  const events: Array<[string, any]> = []
  let answer = () => {}
  const slow = { name: 'slow', rules: [{ validator: () => new Promise<void>((resolve) => (answer = resolve)) }] }
  const fields = ref<Field[]>([...fieldsOf({ form: () => form.value!, model }), slow])
  wrappers.push(
    mount(
      {
        components: { IForm, IFormItem },
        setup: () => ({ model, form, fields, log: (name: string, payload: unknown) => events.push([name, JSON.parse(JSON.stringify(payload))]) }),
        template: `<IForm ref="form" :model="model" @finish="log('finish', $event)" @finish-failed="log('finishFailed', $event)">
          <IFormItem v-for="field in fields" :key="String(field.name)" :label="String(field.name)" :name="field.name" :rules="field.rules"><span /></IFormItem>
        </IForm>`,
      },
      { attachTo: document.body },
    ),
  )
  return {
    model, events, fields,
    form: () => form.value!,
    submit: async () => {
      document.querySelector('form')!.requestSubmit()
      await settle()
    },
    answer: async () => {
      answer()
      await settle()
    },
  }
}

/** `password` counts its checks; `confirm` has to be the same and keeps the pairs it judged. */
function passwords() {
  const judged: string[] = []
  const checks: string[] = []
  const f = setup({ password: 'x', confirm: 'x' }, ({ model }) => [
    { name: 'password', rules: [{ validator: (_: unknown, value: unknown) => (checks.push(value as string), value !== 'bad' || new Error('Too weak')) }] },
    { name: 'confirm', rules: [{ validator: (_: unknown, value: unknown) => (judged.push(`${model.password}/${value}`), value === model.password || new Error('Differs')) }] },
  ])
  return { ...f, judged, checks }
}

describe('IForm: validate() of one field while a submit waits', () => {
  it('finish has a pair of values that the rule accepted: the other field, which changed too, is checked again', async () => {
    const f = passwords()
    await f.submit()
    Object.assign(f.model, { password: 'y', confirm: 'y' })
    await expect(f.form().validate(['confirm'])).resolves.toEqual({ confirm: 'y' })
    await f.answer()
    expect(f.judged).toEqual(['x/x', 'y/y'])
    expect(f.checks).toEqual(['x', 'y'])
    expect(f.events).toEqual([['finish', { password: 'y', confirm: 'y', slow: 's' }]])
  })

  it('the submit is refused for the other field; the caller hears only of the field it named', async () => {
    const f = passwords()
    await f.submit()
    Object.assign(f.model, { password: 'bad', confirm: 'bad' })
    await expect(f.form().validate(['confirm'])).resolves.toEqual({ confirm: 'bad' })
    await f.answer()
    expect(f.events).toEqual([
      ['finishFailed', { values: { password: 'bad', confirm: 'bad', slow: 's' }, errorFields: [{ name: ['password'], errors: ['Too weak'], warnings: [] }], outOfDate: false }],
    ])
  })

  it('when nothing changed, the other fields are not checked again', async () => {
    const f = passwords()
    await f.submit()
    await f.form().validate(['confirm'])
    await f.answer()
    expect(f.checks).toEqual(['x'])
    expect(f.events).toEqual([['finish', { password: 'x', confirm: 'x', slow: 's' }]])
  })

  it('a list, a date and an instance that are the same start nothing; when one has changed, every field is checked again', async () => {
    const checks: string[] = []
    const values = { list: ['a', { b: 1 }], date: new Date(0), file: new File(['x'], 'x.txt'), one: 1 }
    const f = setup(values, () => Object.keys(values).map((name) => ({ name, rules: [{ validator: () => (checks.push(name), true) }] })))
    await f.submit()
    await f.form().validate(['one'])
    expect(checks).toEqual(['list', 'date', 'file', 'one', 'one'])
    f.model.list[1].b = 2
    f.model.date = new Date(1)
    // The call checks the field it names; the submit compares the others when all have answered.
    await f.form().validate(['one'])
    expect(checks.slice(5)).toEqual(['one'])
    await f.answer()
    expect(checks.slice(6)).toEqual(['list', 'date', 'file', 'one'])
  })

  it('a field without rules has its value of the same moment', async () => {
    const f = setup({ country: 'VN', city: 'Hue' }, ({ model }) => [
      { name: 'country' },
      { name: 'city', rules: [{ validator: (_: unknown, value: unknown) => (model.country === 'VN') === (value === 'Hue') || new Error('Not there') }] },
    ])
    await f.submit()
    Object.assign(f.model, { country: 'FR', city: 'Paris' })
    await f.form().validate(['city'])
    await f.answer()
    expect(f.events).toEqual([['finish', { country: 'FR', city: 'Paris', slow: 's' }]])
  })

  it('a field that is gone and whose value changed is left out, as it is after a validate() of every field', async () => {
    const f = passwords()
    await f.submit()
    f.fields.value = f.fields.value.filter((field) => field.name !== 'password')
    await nextTick()
    Object.assign(f.model, { password: 'y', confirm: 'y' })
    await f.form().validate(['confirm'])
    await f.answer()
    expect(f.events).toEqual([['finish', { confirm: 'y', slow: 's' }]])
  })

  it('an object and a field inside it: both are checked, and the check of the object keeps the value it got', async () => {
    const seen: Values[] = []
    const f = setup({ address: { city: 'old', zip: 1 } }, () => [
      { name: 'address', rules: [{ validator: (_: unknown, value: unknown) => (seen.push(value as Values), true) }] },
      { name: ['address', 'city'], rules: [{ validator: () => true }] },
    ])
    await f.submit()
    f.model.address.city = 'new'
    await f.form().validate([['address', 'city']])
    await f.answer()
    expect(seen).toEqual([{ city: 'old', zip: 1 }, { city: 'new', zip: 1 }])
    expect(f.events).toEqual([['finish', { address: { city: 'new', zip: 1 }, slow: 's' }]])
  })
})

describe('IForm: a rule that validates another field ends', () => {
  it('when it only calls validate()', async () => {
    let runs = 0
    const f = setup({ password: 'x', confirm: 'x' }, ({ form }) => [
      { name: 'password', rules: [{ validator: () => (runs++, void form().validate(['confirm']), true) }] },
      { name: 'confirm', rules: [{ validator: () => true }] },
    ])
    await f.submit()
    Object.assign(f.model, { password: 'y', confirm: 'y' })
    await f.form().validate(['confirm'])
    await f.answer()
    expect(runs).toBe(2)
    expect(f.events).toEqual([['finish', { password: 'y', confirm: 'y', slow: 's' }]])
  })

  it.each(['at once', 'after an await'])('when it also writes a new value of its own field each time, %s: the submit is given up as out of date', async (when) => {
    let runs = 0
    const f = setup({ count: 0, other: 'o' }, ({ form, model }) => [
      {
        name: 'count',
        rules: [{
          validator: async () => {
            // Far above what the form allows, so that a form without a limit fails this test and does not hang it.
            if (++runs > 400) return
            if (when === 'after an await') await null
            model.count++
            void form().validate(['other'])
          },
        }],
      },
      { name: 'other', rules: [{ validator: () => true }] },
    ])
    await f.submit()
    // The submit compares the values when all have answered, so the slow field has to answer in each round.
    // Not further than 5 seconds of the clock: the form has to give up by then.
    for (const end = Date.now() + 5000; Date.now() < end && !f.events.length; ) {
      await f.answer()
      await vi.advanceTimersToNextTimerAsync()
    }
    expect(runs).toBeLessThan(200)
    expect(f.events).toHaveLength(1)
    expect(f.events[0]).toMatchObject(['finishFailed', { errorFields: [], outOfDate: true }])
    await f.answer()
    expect(f.events).toHaveLength(1)
    expect([...document.querySelectorAll('.i-form-item')].map((el) => el.getAttribute('data-status'))).not.toContain('validating')
  })
})
