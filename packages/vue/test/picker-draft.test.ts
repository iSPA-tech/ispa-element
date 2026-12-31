import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { IDatePicker, IForm, IFormItem, IRangePicker, ITimePicker, ITimeRangePicker } from '../src/index.ts'
import { complaint, sequences } from '../../core/test/picker-sequences.ts'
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
  it('goes with Escape, and does not come back', async () => {
    const f = setup(RANGE, OLD, kind)
    await press(f.fields()[0]!)
    await day('2026-12-16')
    await day('2026-12-18')
    await key(f.fields()[0]!, 'Escape')
    expect(document.querySelector('.i-picker-panel')).toBeNull()
    expect(f.texts()).toEqual(['2026-12-10 08:00', '2026-12-14 17:00'])
    await f.save()
    await press(f.fields()[0]!)
    await f.save()
    expect(f.sent.mock.calls).toEqual([[OLD], [OLD]])
  })
  it('is the value after a press on the empty page, and half a pair stays with the reason', async () => {
    const f = setup(RANGE, OLD, kind)
    await press(f.fields()[0]!)
    await day('2026-12-16')
    await press(f.w.get('p').element as HTMLElement)
    expect([document.querySelector('.i-picker-panel'), f.model.due, f.texts(), f.error()]).toEqual([null, OLD, ['2026-12-16 08:00', ''], 'Enter both dates'])
    await press(f.fields()[1]!)
    await day('2026-12-18')
    await press(f.w.get('p').element as HTMLElement)
    expect([f.model.due, f.error()]).toEqual([NEW, ''])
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

describe('what is shown is what is sent', () => {
  const SHORT = ['2026-12-10 10:00:00', '2026-12-10 12:00:00']
  const type = async (f: ReturnType<typeof setup>, end: 0 | 1, text: string, enter = true) => {
    const field = f.fields()[end]!
    field.focus()
    field.value = text
    field.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    if (enter) await key(field, 'Enter')
  }
  const KINDS = {
    range: { tag: RANGE, value: SHORT, day: '2026-12-10 ' },
    'times with auto-swap': { tag: TIMES.replace(' value-format', ' auto-swap value-format'), value: ['10:00', '12:00'], day: '' },
  }
  it.each(['range', 'times with auto-swap'] as const)('%s: a typed end that waits, and then a time in the panel that is the value again', async (name) => {
    const kind = KINDS[name]
    for (const [end, typed, back] of [[0, '13:00', 10], [1, '09:00', 12]] as const) {
      const f = setup(kind.tag, kind.value, 'native')
      await press(f.fields()[end]!)
      await type(f, end, kind.day + typed)
      await hour(back)
      expect(f.texts()).toEqual([`${kind.day}10:00`, `${kind.day}12:00`])
      await f.save()
      expect(f.sent.mock.calls).toEqual([[kind.value]])
      f.w.unmount()
      wrappers.pop()
    }
  })
  it.each(['range', 'times with auto-swap'] as const)('%s: any order of typing, Enter and choices', async (name) => {
    const kind = KINDS[name]
    const wrong: string[] = []
    for (const steps of sequences(300)) {
      const f = setup(kind.tag, kind.value, 'native')
      for (const step of steps) {
        if (step.do === 'type') await type(f, step.end, kind.day + step.time, step.enter)
        else if (step.do === 'hour') document.querySelector('.i-picker-panel') && (await hour(step.hour))
        else if (step.do === 'field') await press(f.fields()[step.end]!)
        else if (step.do === 'page') await press(f.w.get('p').element as HTMLElement)
        else await key(document.activeElement!, 'Escape')
      }
      const before = f.texts()
      await f.save()
      const says = complaint({ before, after: f.texts(), sent: f.sent.mock.calls.map(([pair]) => (pair as string[]).map((text) => text.replace(/(\d\d:\d\d):00$/, '$1'))), error: f.error() })
      if (says) wrong.push(`${JSON.stringify(steps)} ${says}`)
      f.w.unmount()
      wrappers.pop()
    }
    expect(wrong).toEqual([])
  }, 60000)
  it('a blocked day is refused by OK and by Enter in the other field, as by Save', async () => {
    const blocked = (date: { format(f: string): string }) => date.format('YYYY-MM-DD') === '2026-12-12'
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 12) })
    try {
      const one = setup('<IDatePicker v-model="model.due" value-format="YYYY-MM-DD HH:mm" format="YYYY-MM-DD HH:mm" :show-time="{ format: \'HH:mm\' }" :disabled-date="blocked" />', null, 'native', { blocked })
      await press(one.fields()[0]!)
      await hour(9)
      await click('[data-part="ok"]')
      expect([one.model.due, one.texts(), one.error()]).toEqual([null, ['2026-12-12 09:00'], 'This date is not available'])
      await one.save()
      expect(one.sent).not.toHaveBeenCalled()
      one.w.unmount()
      wrappers.pop()
      const two = setup(RANGE.replace(' @text', ' :disabled-date="blocked" @text'), null, 'native', { blocked })
      await press(two.fields()[0]!)
      await hour(9)
      await type(two, 1, '2026-12-14 17:00')
      await two.save()
      expect([two.sent.mock.calls, two.model.due, two.error()]).toEqual([[], null, 'This date is not available'])
    } finally {
      vi.useRealTimers()
    }
  })
  it('an end that the page fixed is not swapped, cleared by a new start, or filled by the next press', async () => {
    const fixed = setup(RANGE.replace(' @text', ' :disabled="[true, false]" @text'), OLD, 'native')
    await type(fixed, 1, '2026-12-05 09:00')
    await fixed.save()
    expect([fixed.sent.mock.calls, fixed.texts(), fixed.error()]).toEqual([[], ['2026-12-10 08:00', '2026-12-05 09:00'], 'The end is before the start'])
    await type(fixed, 1, '2026-12-15 09:00')
    await fixed.save()
    expect(fixed.sent.mock.calls).toEqual([[['2026-12-10 08:00:00', '2026-12-15 09:00:00']]])
    fixed.w.unmount()
    wrappers.pop()
    const start = setup(RANGE.replace(' @text', ' :disabled="[false, true]" @text'), OLD, 'native')
    await press(start.fields()[0]!)
    await day('2026-12-11')
    await day('2026-12-12')
    await start.save()
    expect(start.sent.mock.calls).toEqual([[['2026-12-12 08:00:00', '2026-12-14 17:00:00']]])
  })
  // Run once with TZ=America/New_York, where the clocks skip 02:00 to 03:00 on that day.
  it('a time without a day is the one that is written, also on the day of a clock change', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 8, 12) })
    try {
      const f = setup('<ITimePicker v-model="model.due" value-format="HH:mm" format="HH:mm" />', '02:30', 'native')
      expect(f.texts()).toEqual(['02:30'])
      await type(f, 0, '02:45')
      await f.save()
      expect(f.sent.mock.calls).toEqual([['02:45']])
      f.model.due = null
      await flushPromises()
      await press(f.fields()[0]!)
      await hour(2)
      await f.save()
      expect(f.sent.mock.calls[1]).toEqual(['02:00'])
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('other formats that a person may type', () => {
  const type = async (field: HTMLInputElement, text: string) => {
    field.value = text
    field.dispatchEvent(new Event('input', { bubbles: true }))
    await key(field, 'Enter')
  }
  it('a date is taken, shown in the format of the field and sent in the format of the value; a wrong one never sends the old value', async () => {
    const page = setup('<IDatePicker v-model="model.due" value-format="YYYY-MM-DD" format="D MMM YYYY" :input-formats="[\'D/M/YYYY\']" @text-error="report" />', '2026-12-10', 'iform')
    await type(page.fields()[0]!, '31/12/2026')
    expect([page.texts(), page.model.due]).toEqual([['31 Dec 2026'], '2026-12-31'])
    await type(page.fields()[0]!, '31/11/2026')
    await page.save()
    expect([page.texts(), page.model.due, page.sent.mock.calls]).toEqual([['31/11/2026'], '2026-12-31', []])
    await type(page.fields()[0]!, '30/11/2026')
    await page.save()
    expect(page.sent.mock.calls).toEqual([['2026-11-30']])
  })
  it('both ends of a range take them', async () => {
    const page = setup('<IRangePicker v-model="model.due" value-format="YYYY-MM-DD" format="D MMM YYYY" :input-formats="[\'D/M/YYYY\']" />', null, 'none')
    await type(page.fields()[0]!, '1/2/2027')
    await type(page.fields()[1]!, '14/2/2027')
    expect([page.texts(), page.model.due]).toEqual([['1 Feb 2027', '14 Feb 2027'], ['2027-02-01', '2027-02-14']])
  })
  it('a week is still chosen in the calendar only', async () => {
    const page = setup('<IDatePicker v-model="model.due" picker="week" value-format="YYYY-MM-DD" :input-formats="[\'D/M/YYYY\']" />', '2026-12-14', 'none')
    await type(page.fields()[0]!, '31/12/2026')
    expect(page.model.due).toBe('2026-12-14')
  })
})
