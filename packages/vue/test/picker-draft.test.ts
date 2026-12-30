import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { IDatePicker, IForm, IFormItem, IRangePicker, ITimePicker, ITimeRangePicker } from '../src/index.ts'
import { loadDayjs } from '../src/pickers/date-value.ts'

// A choice in the open panel that OK did not confirm yet, when a form is sent. What a browser sends is in packages/gate/src/behaviour.spec.ts.
beforeAll(() => loadDayjs())
const wrappers: Array<{ unmount(): void }> = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

const RANGE = '<IRangePicker v-model="model.due" value-format="YYYY-MM-DD HH:mm:ss" format="YYYY-MM-DD HH:mm" :show-time="{ format: \'HH:mm\' }" @text-error="report" />'
const TIMES = '<ITimeRangePicker v-model="model.due" value-format="HH:mm" format="HH:mm" @text-error="report" />'
const OLD = ['2026-12-10 08:00:00', '2026-12-14 17:00:00']
const NEW = ['2026-12-16 08:00:00', '2026-12-18 17:00:00']

function setup(picker: string, due: unknown, kind: 'iform' | 'native' | 'none', more: Record<string, unknown> = {}) {
  const model = reactive<Record<string, unknown>>({ due })
  const sent = vi.fn()
  const report = vi.fn()
  const inside = `${picker}<input id="note"><p>Text</p>`
  const template = {
    iform: `<IForm :model="model" @finish="(values) => sent(values.due)"><IFormItem name="due" label="Due">${inside}</IFormItem><button>Save</button></IForm>`,
    native: `<form @submit.prevent="sent(model.due)">${inside}<button>Save</button></form>`,
    // No form: the page sends the model itself.
    none: `<div>${inside}<button type="button" @click="sent(model.due)">Save</button></div>`,
  }[kind]
  const w = mount({ components: { IDatePicker, IForm, IFormItem, IRangePicker, ITimePicker, ITimeRangePicker }, setup: () => ({ model, sent, report, ...more }), template }, { attachTo: document.body })
  wrappers.push(w)
  const fields = () => [...(w.element as HTMLElement).querySelectorAll<HTMLInputElement>('input[role="combobox"]')]
  return {
    w, model, sent, report, fields,
    texts: () => fields().map((el) => el.value),
    error: () => w.get('[data-part="error"]').text(),
    save: () => press([...(w.element as HTMLElement).querySelectorAll<HTMLElement>('button')].find((el) => el.textContent === 'Save')!),
    async requestSubmit() {
      ;(w.element as HTMLFormElement).requestSubmit()
      await flushPromises()
    },
  }
}
/** A press as a browser makes it: the pointer goes down, the focus moves, the click comes. */
async function press(el: HTMLElement) {
  el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true }))
  if (el.matches('button, input')) el.focus()
  else (document.activeElement as HTMLElement).blur()
  await flushPromises()
  el.click()
  await flushPromises()
}
const key = async (el: Element, name: string) => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
  await flushPromises()
}
const click = async (selector: string) => {
  document.querySelector<HTMLElement>(selector)!.click()
  await flushPromises()
}
const day = (date: string) => click(`[role="gridcell"][data-date="${date}"]`)
const hour = (value: number) => click(`[data-column="hour"] [data-value="${value}"]`)

describe.each(['iform', 'native', 'none'] as const)('a pair chosen in the open panel, in a page with %s', (kind) => {
  it('is sent by a press on Save', async () => {
    const f = setup(RANGE, OLD, kind)
    await press(f.fields()[0]!)
    await day('2026-12-16')
    await day('2026-12-18')
    expect(f.model.due).toEqual(OLD)
    await f.save()
    expect(f.sent.mock.calls).toEqual([[NEW]])
  })
  it('is refused at its field when it is half a pair', async () => {
    const f = setup(RANGE, OLD, kind)
    await press(f.fields()[0]!)
    await day('2026-12-16')
    await f.save()
    expect(f.model.due).toEqual(OLD)
    expect(f.texts()).toEqual(['2026-12-16 08:00', ''])
    expect(f.fields()[1]!.getAttribute('aria-invalid')).toBe('true')
    // Without a form nothing can stop the page: the event tells it before the click.
    expect(f.report.mock.calls).toEqual([['Enter both dates']])
    expect(f.sent).toHaveBeenCalledTimes(kind === 'none' ? 1 : 0)
    if (kind === 'none') return
    await f.requestSubmit()
    expect(f.sent).not.toHaveBeenCalled()
  })
  it('goes with Escape and with a press on the empty page, and does not come back', async () => {
    for (const drop of ['Escape', 'press']) {
      const f = setup(RANGE, OLD, kind)
      await press(f.fields()[0]!)
      await day('2026-12-16')
      await day('2026-12-18')
      if (drop === 'Escape') await key(f.fields()[0]!, 'Escape')
      else await press(f.w.get('p').element as HTMLElement)
      expect(document.querySelector('.i-picker-panel')).toBeNull()
      expect(f.texts()).toEqual(['2026-12-10 08:00', '2026-12-14 17:00'])
      await f.save()
      await press(f.fields()[0]!)
      await f.save()
      expect(f.sent.mock.calls).toEqual([[OLD], [OLD]])
      f.w.unmount()
      wrappers.pop()
    }
  })
  it('is the value after a press on another field', async () => {
    const f = setup(RANGE, OLD, kind)
    await press(f.fields()[0]!)
    await day('2026-12-16')
    await day('2026-12-18')
    await press(f.w.get<HTMLElement>('#note').element)
    expect(f.model.due).toEqual(NEW)
  })
})

describe('the other ways to send, and the other pickers', () => {
  it.each(['iform', 'native'] as const)('%s: requestSubmit sends the pair of the open panel, once', async (kind) => {
    const f = setup(RANGE, OLD, kind)
    await press(f.fields()[0]!)
    await day('2026-12-16')
    await day('2026-12-18')
    await f.requestSubmit()
    expect(f.sent.mock.calls).toEqual([[NEW]])
  })
  it('Enter in the field takes the pair, and refuses half of one', async () => {
    const f = setup(RANGE, OLD, 'native')
    await press(f.fields()[0]!)
    await day('2026-12-16')
    await key(f.fields()[0]!, 'Enter')
    expect([f.error(), f.model.due]).toEqual(['Enter both dates', OLD])
    await day('2026-12-18')
    expect(f.error()).toBe('')
    await key(f.fields()[0]!, 'Enter')
    expect(f.model.due).toEqual(NEW)
    expect(document.querySelector('.i-picker-panel')).toBeNull()
  })
  it.each([
    ['a date with a time', '<IDatePicker v-model="model.due" value-format="YYYY-MM-DD HH:mm" format="YYYY-MM-DD HH:mm" :show-time="{ format: \'HH:mm\' }" />', '2026-12-10 08:00', () => day('2026-12-16'), '2026-12-16 08:00'],
    ['a time', '<ITimePicker v-model="model.due" value-format="HH:mm" format="HH:mm" />', '08:00', () => hour(9), '09:00'],
    ['a pair of times', TIMES, ['08:00', '17:00'], () => hour(9), ['09:00', '17:00']],
  ])('%s chosen in the open panel is sent', async (_, picker, old, choose, next) => {
    for (const kind of ['iform', 'native', 'none'] as const) {
      const f = setup(picker, old, kind)
      await press(f.fields()[0]!)
      await choose()
      expect(f.model.due).toEqual(old)
      await f.save()
      expect(f.sent.mock.calls, kind).toEqual([[next]])
      f.w.unmount()
      wrappers.pop()
    }
  })
  it('a time chosen in the panel that makes a blocked date stops the form, with the date in the field', async () => {
    const f = setup('<IDatePicker v-model="model.due" value-format="YYYY-MM-DD HH:mm" format="YYYY-MM-DD HH:mm" :show-time="{ format: \'HH:mm\' }" :disabled-date="nine" />', '2026-12-10 08:00', 'native', { nine: (date: Date) => new Date(date).getHours() === 9 })
    await press(f.fields()[0]!)
    await hour(9)
    await f.save()
    expect(f.sent).not.toHaveBeenCalled()
    expect([f.texts()[0], f.error()]).toEqual(['2026-12-10 09:00', 'This date is not available'])
  })
  it('a pair of times: half of it stops the form, and an end before the start does too', async () => {
    const f = setup(TIMES, null, 'native')
    await press(f.fields()[0]!)
    await hour(9)
    await f.save()
    expect(f.sent).not.toHaveBeenCalled()
    expect(f.error()).toBe('Enter both times')
    f.w.unmount()
    wrappers.pop()
    const g = setup(TIMES, ['08:00', '17:00'], 'native')
    await press(g.fields()[0]!)
    await hour(19)
    await g.save()
    await g.requestSubmit()
    expect(g.sent).not.toHaveBeenCalled()
    expect([g.texts(), g.error()]).toEqual([['19:00', '17:00'], 'The end is before the start'])
  })
  it('the clear button empties the value while a pair is being chosen', async () => {
    const f = setup(RANGE, OLD, 'native')
    await press(f.fields()[0]!)
    await day('2026-12-16')
    f.w.get<HTMLElement>('[data-part="clear"]').element.click()
    await flushPromises()
    await f.save()
    expect(f.sent.mock.calls).toEqual([[null]])
  })
})
