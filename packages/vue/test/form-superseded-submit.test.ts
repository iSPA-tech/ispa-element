import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { reactive, ref } from 'vue'
import { IForm, IFormItem, IInput } from '../src/index.ts'

// VALIDATE-2: a submit and a `validate()` that overlap. The submit starts its own run after the `submit` event; a newer
// `validate()` makes that run out of date before it has answered.

type Model = { title: string; note: string }
type Info = { values: Partial<Model>; errorFields: Array<{ name: string[]; errors: string[]; warnings: string[] }>; outOfDate: boolean }
type Outcome = { resolved: unknown } | { rejected: Info }
type FormApi = { validate(names?: string[]): Promise<unknown> }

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

const REQUIRED = [{ required: true, message: 'Needed' }]
const failure = (values: Partial<Model>, name?: string) => ({ values, errorFields: name ? [{ name: [name], errors: ['Needed'], warnings: [] }] : [] })

/** A form with two required fields that writes down what it emits. `outcome` is what a call of `validate()` gives its caller. */
function setup(values: Model, onSubmit: (tools: { validate: FormApi['validate']; model: Model }) => unknown = () => {}, options: { rules?: unknown[]; errorSummary?: boolean } = {}) {
  const model = reactive({ ...values })
  const formRef = ref<FormApi>()
  const events: Array<['finish', unknown] | ['finishFailed', unknown]> = []
  const outcomes: Array<Promise<Outcome>> = []
  const validate: FormApi['validate'] = (names) => {
    const call = formRef.value!.validate(names)
    outcomes.push(call.then((resolved) => ({ resolved }), (rejected: Info) => ({ rejected })))
    return call
  }
  const w = mount(
    {
      components: { IForm, IFormItem, IInput },
      setup: () => ({
        model,
        formRef,
        titleRules: options.rules ?? REQUIRED,
        noteRules: REQUIRED,
        errorSummary: options.errorSummary ?? false,
        onSubmit: () => void onSubmit({ validate, model }),
        onFinish: (v: unknown) => events.push(['finish', v]),
        onFailed: (i: unknown) => events.push(['finishFailed', i]),
      }),
      template: `<IForm ref="formRef" :model="model" :error-summary="errorSummary" @submit="onSubmit" @finish="onFinish" @finish-failed="onFailed">
        <IFormItem label="Title" name="title" :rules="titleRules"><IInput v-model:value="model.title" /></IFormItem>
        <IFormItem label="Note" name="note" :rules="noteRules"><IInput v-model:value="model.note" /></IFormItem>
      </IForm>`,
    },
    { attachTo: document.body },
  )
  wrappers.push(w)
  return {
    model,
    events,
    validate,
    outcomes: () => Promise.all(outcomes),
    submit: () => void w.find('form').element.dispatchEvent(new Event('submit', { cancelable: true })),
    help: () => [...document.querySelectorAll('[data-part="help"] > div')].map((el) => el.textContent),
  }
}

/** A validator whose answers the test gives, one for each run. */
function heldRule() {
  const answers: Array<(error?: string) => void> = []
  const validator = () => new Promise<void>((resolve, reject) => answers.push((error) => (error ? reject(error) : resolve())))
  return { rules: [{ validator }], answers }
}

const VALID = { title: 'a', note: 'b' }
const INVALID = { title: '', note: 'b' }

describe('IForm: a submit handler that calls validate()', () => {
  it('after an await, valid: one finish', async () => {
    const f = setup(VALID, async ({ validate }) => {
      await Promise.resolve()
      await validate()
    })
    f.submit()
    await settle()
    expect(f.events).toEqual([['finish', VALID]])
    expect(await f.outcomes()).toEqual([{ resolved: VALID }])
  })

  it('at once, valid: one finish, and the call itself is out of date', async () => {
    const f = setup(VALID, ({ validate }) => validate().catch(() => {}))
    f.submit()
    await settle()
    expect(f.events).toEqual([['finish', VALID]])
    expect(await f.outcomes()).toEqual([{ rejected: { ...failure(VALID), outOfDate: true } }])
  })

  it('after an await, invalid: one finishFailed that is not stale, the error on the field, the focus on it', async () => {
    const f = setup(INVALID, async ({ validate }) => {
      await Promise.resolve()
      await validate().catch(() => {})
    })
    f.submit()
    await settle()
    expect(f.events).toEqual([['finishFailed', { ...failure(INVALID, 'title'), outOfDate: false }]])
    expect(f.help()).toEqual(['Needed'])
    expect(document.activeElement?.id).toBe('form_item_title')
    expect(await f.outcomes()).toEqual([{ rejected: { ...failure(INVALID, 'title'), outOfDate: false } }])
  })

  it('at once, invalid: one finishFailed, the error on the field', async () => {
    const f = setup(INVALID, ({ validate }) => validate().catch(() => {}))
    f.submit()
    await settle()
    expect(f.events).toEqual([['finishFailed', { ...failure(INVALID, 'title'), outOfDate: false }]])
    expect(f.help()).toEqual(['Needed'])
    expect(await f.outcomes()).toEqual([{ rejected: { ...failure(INVALID, 'title'), outOfDate: true } }])
  })

  it.each([
    ['valid', VALID, [['finish', VALID]]],
    ['invalid', INVALID, [['finishFailed', { ...failure(INVALID, 'title'), outOfDate: false }]]],
  ])('before and after an await, %s: one event', async (_, values, events) => {
    const f = setup(values, async ({ validate }) => {
      validate().catch(() => {})
      await Promise.resolve()
      await validate().catch(() => {})
    })
    f.submit()
    await settle()
    expect(f.events).toEqual(events)
  })

  it.each([
    ['valid', VALID, [['finish', VALID]]],
    ['invalid', INVALID, [['finishFailed', { ...failure(INVALID, 'title'), outOfDate: false }]]],
  ])('after the submit has answered, %s: one event', async (_, values, events) => {
    const f = setup(values, async ({ validate }) => {
      await settle()
      await validate().catch(() => {})
    })
    f.submit()
    await settle()
    await settle()
    expect(f.events).toEqual(events)
  })

  it('after an await, invalid, with the error summary: the summary shows', async () => {
    const f = setup(INVALID, async ({ validate }) => {
      await Promise.resolve()
      await validate().catch(() => {})
    }, { errorSummary: true })
    f.submit()
    await settle()
    expect(f.events).toHaveLength(1)
    expect(document.querySelectorAll('[data-part="summary-link"]')).toHaveLength(1)
    expect(document.activeElement?.getAttribute('data-part')).toBe('summary-title')
  })

  it('that checks only some fields: the submit still speaks for all of them', async () => {
    const values = { title: 'a', note: '' }
    const f = setup(values, async ({ validate }) => {
      await Promise.resolve()
      await validate(['title'])
    })
    f.submit()
    await settle()
    expect(f.events).toEqual([['finishFailed', { ...failure(values, 'note'), outOfDate: false }]])
    expect(f.help()).toEqual(['Needed'])
    expect(await f.outcomes()).toEqual([{ resolved: { title: 'a' } }])
  })

  it('that corrects two fields and checks each on its own: one finish', async () => {
    const f = setup({ title: '', note: '' }, async ({ validate, model }) => {
      await Promise.resolve()
      Object.assign(model, VALID)
      validate(['title']).catch(() => {})
      await validate(['note'])
    })
    f.submit()
    await settle()
    expect(f.events).toEqual([['finish', VALID]])
    expect(f.help()).toEqual([])
  })

  it('that corrects the model first: one finish with the corrected values', async () => {
    const f = setup(INVALID, async ({ validate, model }) => {
      await Promise.resolve()
      model.title = 'fixed'
      await validate()
    })
    f.submit()
    await settle()
    expect(f.events).toEqual([['finish', { title: 'fixed', note: 'b' }]])
    expect(f.help()).toEqual([])
  })

  it('that empties a required field first: no finish with values that did not pass', async () => {
    const f = setup(VALID, async ({ validate, model }) => {
      await Promise.resolve()
      model.title = ''
      await validate().catch(() => {})
    })
    f.submit()
    await settle()
    expect(f.events).toEqual([['finishFailed', { ...failure(INVALID, 'title'), outOfDate: false }]])
    expect(f.help()).toEqual(['Needed'])
  })
})

describe('IForm: runs that overlap', () => {
  it.each([
    ['the older run answers first', [0, 1]],
    ['the newer run answers first', [1, 0]],
  ])('a validate() from outside the handler during a submit, %s: one finish', async (_, order) => {
    const held = heldRule()
    const f = setup(VALID, undefined, { rules: held.rules })
    f.submit()
    await settle()
    void f.validate()
    for (const i of order) {
      held.answers[i]!()
      await settle()
    }
    expect(f.events).toEqual([['finish', VALID]])
    expect(await f.outcomes()).toEqual([{ resolved: VALID }])
  })

  it('a newer validate() that has not answered: the submit waits for it, then emits once', async () => {
    const held = heldRule()
    const f = setup(VALID, undefined, { rules: held.rules })
    f.submit()
    void f.validate()
    held.answers[0]!()
    await settle()
    expect(f.events).toEqual([])
    held.answers[1]!()
    await settle()
    expect(f.events).toEqual([['finish', VALID]])
  })

  it('two submits: only the last one emits', async () => {
    const held = heldRule()
    const f = setup(VALID, undefined, { rules: held.rules })
    f.submit()
    f.submit()
    held.answers.forEach((answer) => answer())
    await settle()
    expect(f.events).toEqual([['finish', VALID]])
  })

  it('validate() without a submit emits nothing, and gives its result to the caller', async () => {
    const valid = setup(VALID)
    void valid.validate()
    const invalid = setup(INVALID)
    invalid.validate().catch(() => {})
    await settle()
    expect([valid.events, invalid.events]).toEqual([[], []])
    expect(await valid.outcomes()).toEqual([{ resolved: VALID }])
    expect(await invalid.outcomes()).toEqual([{ rejected: { ...failure(INVALID, 'title'), outOfDate: false } }])
  })

  it('two validate() calls without a submit emit nothing; the older one rejects as out of date', async () => {
    const f = setup(VALID)
    f.validate().catch(() => {})
    void f.validate()
    await settle()
    expect(f.events).toEqual([])
    expect(await f.outcomes()).toEqual([{ rejected: { ...failure(VALID), outOfDate: true } }, { resolved: VALID }])
  })
})
