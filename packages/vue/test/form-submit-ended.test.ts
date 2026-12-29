import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive, ref } from 'vue'
import { IForm, IFormItem } from '../src/index.ts'

// `submitEnded`, an internal prop that is not public API: why a submit ended without `finish` although no rule refused it.

type FormApi = { validate(names?: string[]): Promise<unknown>; resetFields(names?: string[]): void }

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

function setup(options: { timeout?: number; model?: false; validator?: (tools: { form: () => FormApi; model: { title: number; note: number } }) => unknown } = {}) {
  const model = reactive({ title: 1, note: 1 })
  const form = ref<FormApi>()
  const log: unknown[] = []
  const answers: Array<(error?: string) => void> = []
  const held = () => new Promise<void>((resolve, reject) => answers.push((error) => (error ? reject(error) : resolve())))
  const own = options.validator
  const rules = [{ validator: own ? () => own({ form: () => form.value!, model }) : held }]
  const w = mount(
    {
      components: { IForm, IFormItem },
      setup: () => ({
        model: options.model === false ? undefined : model,
        form, rules,
        timeout: options.timeout,
        ended: (info: unknown) => log.push(['ended', info]),
        event: (name: string, payload: unknown) => log.push([name, JSON.parse(JSON.stringify(payload))]),
      }),
      template: `<IForm ref="form" :model="model" :submit-timeout="timeout" :submit-ended="ended" @finish="event('finish', $event)" @finish-failed="event('finishFailed', $event)">
        <IFormItem label="Title" name="title" :rules="rules"><span /></IFormItem>
        <IFormItem label="Note" name="note"><span /></IFormItem>
      </IForm>`,
    },
    { attachTo: document.body },
  )
  wrappers.push(w)
  return {
    w, model, log, answers,
    form: () => form.value!,
    submit: () => void document.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true })),
  }
}
const ended = (cause: string) => ['ended', { cause }]
const VALUES = { title: 1, note: 1 }

describe('IForm: the internal cause of a submit that ended without finish', () => {
  it('superseded: a newer submit replaced it; the newer one is answered and has no cause', async () => {
    const f = setup()
    f.submit()
    f.submit()
    expect(f.log).toEqual([ended('superseded')])
    f.answers.forEach((answer) => answer())
    await settle()
    expect(f.log).toEqual([ended('superseded'), ['finish', VALUES]])
  })

  it.each(['resetFields()', 'resetFields of one field', 'an unmount'])('cancelled: %s', async (how) => {
    const f = setup()
    f.submit()
    if (how === 'an unmount') f.w.unmount()
    else f.form().resetFields(how === 'resetFields()' ? undefined : ['note'])
    f.answers[0]!('Late')
    await settle()
    expect(f.log).toEqual([ended('cancelled')])
  })

  it('cancelled: a form without a model has nothing to check', async () => {
    const f = setup({ model: false })
    f.submit()
    await settle()
    expect(f.log).toEqual([ended('cancelled')])
  })

  it('timeout: the cause comes before the event', async () => {
    const f = setup({ timeout: 5 })
    f.submit()
    await vi.advanceTimersByTimeAsync(20)
    expect(f.log).toEqual([ended('timeout'), ['finishFailed', { values: VALUES, errorFields: [], outOfDate: false, reason: 'timeout' }]])
  })

  it('validation_limit: a rule never settles; the event has no reason, because the cause is not public', async () => {
    let runs = 0
    const f = setup({
      validator: async ({ form, model }) => {
        if (++runs > 3000) return
        model.title++
        void form().validate(['note'])
      },
    })
    f.submit()
    await until(() => f.log.length > 0)
    expect(f.log).toEqual([ended('validation_limit'), ['finishFailed', { values: { title: expect.any(Number), note: 1 }, errorFields: [], outOfDate: true }]])
  })

  it('a submit that passes or that a rule refuses has no cause, also not when the form is reset or removed later', async () => {
    const f = setup()
    f.submit()
    f.answers[0]!()
    await settle()
    f.submit()
    f.answers[1]!('Taken')
    await settle()
    f.form().resetFields()
    f.w.unmount()
    expect(f.log).toEqual([['finish', VALUES], ['finishFailed', { values: VALUES, errorFields: [{ name: ['title'], errors: ['Taken'], warnings: [] }], outOfDate: false }]])
  })
})
