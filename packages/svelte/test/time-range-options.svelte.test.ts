// @vitest-environment jsdom
import { flushSync, mount, unmount } from 'svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ITimeRangePicker } from '../src/index.ts'
// jsdom has no popovers: the same stand-ins as the tests of the script use.
import '../../html/test/setup.ts'
// The components load this script when they mount. Loaded here first, no case has to wait for the disk.
import '@ispa-tech/element-html'

// The behaviour matrix of the two options through the component: what is typed, what the form sends and what the page hears.

afterEach(() => void (document.body.innerHTML = ''))

const at = (hours: number) => new Date(2026, 11, 14, hours)
type Pair = [string, string]
const OLD: Pair = ['08:00', '17:30']
/** A refused pair: the form sends neither end. */
const NONE: string[] = []

async function make(options: { autoSwap?: boolean; allowOvernight?: boolean }, value: [Date, Date] | null = [at(8), new Date(2026, 11, 14, 17, 30)]) {
  const onchange = vi.fn()
  const form = document.body.appendChild(document.createElement('form'))
  const picker = mount(ITimeRangePicker, { target: form, props: { value, onchange, name: 'at', ...options } as never })
  flushSync()
  await vi.waitFor(() => expect(form.querySelectorAll('[role="combobox"]')).toHaveLength(2))
  const [start, end] = [...form.querySelectorAll<HTMLInputElement>('[role="combobox"]')] as [HTMLInputElement, HTMLInputElement]
  const put = (input: HTMLInputElement, text: string, key: string, next: HTMLInputElement | null) => {
    input.focus()
    input.value = text
    input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    if (next) next.focus()
    else input.blur()
    flushSync()
  }
  return {
    onchange, form, start, end, put,
    both: ([from, to]: Pair, key: string) => {
      put(start, from, key, end)
      put(end, to, key, null)
    },
    sent: () => new FormData(form).getAll('at'),
    shown: () => [start.value, end.value],
    line: (part: string) => form.querySelector(`[data-part="${part}"]`)?.textContent ?? '',
    done: () => unmount(picker),
  }
}

const OPTIONS = { released: {}, swap: { autoSwap: true }, refuse: { autoSwap: false }, overnight: { allowOvernight: true, autoSwap: false } }
type Mode = keyof typeof OPTIONS
type Result = { sent: Pair | string[]; shown?: Pair; hint?: string; error?: string }
const PAST_MIDNIGHT: Record<Mode, Result> = {
  released: { sent: ['06:00', '22:00'] },
  swap: { sent: ['06:00', '22:00'], hint: 'Swapped' },
  refuse: { sent: NONE, shown: ['22:00', '06:00'], error: 'The end is before the start' },
  overnight: { sent: ['22:00', '06:00'], hint: 'Next day' },
}
const ONE_END_OVER_OLD: Record<Mode, Result> = {
  released: { sent: ['17:30', '19:00'] },
  swap: { sent: ['17:30', '19:00'], hint: 'Swapped' },
  refuse: { sent: NONE, shown: ['19:00', '17:30'], error: 'The end is before the start' },
  overnight: { sent: ['19:00', '17:30'], hint: 'Next day' },
}

describe.each(Object.keys(OPTIONS) as Mode[])('ITimeRangePicker, %s', (mode) => {
  describe.each(['Enter', 'Tab'])('with %s', (key) => {
    const check = async (typed: (made: Awaited<ReturnType<typeof make>>) => void, { sent, shown = sent as Pair, hint = '', error = '' }: Result) => {
      const made = await make(OPTIONS[mode])
      typed(made)
      expect(made.sent()).toEqual(sent)
      expect(made.shown()).toEqual(shown)
      expect(made.line('hint')).toBe(hint)
      expect(made.line('error')).toBe(error)
      // A refused pair gives the page nothing; what it gets is what the form sends.
      if (error) expect(made.onchange).not.toHaveBeenCalled()
      else expect(made.onchange.mock.lastCall![0].map((date: Date) => date.getHours())).toEqual(sent.map((text) => Number(text.slice(0, 2))))
      void made.done()
    }

    it('one end typed past the old other end, then leaving', () => check((made) => made.put(made.start, '19:00', key, null), ONE_END_OVER_OLD[mode]))
    it('a pair that passes midnight', () => check((made) => made.both(['22:00', '06:00'], key), PAST_MIDNIGHT[mode]))
    it('both ends the same time', () => check((made) => made.both(['09:00', '09:00'], key), { sent: ['09:00', '09:00'] }))
  })
})

describe.each(Object.keys(OPTIONS) as Mode[])('ITimeRangePicker, %s, the rest of the matrix', (mode) => {
  const run = async (typed: (made: Awaited<ReturnType<typeof make>>) => void, sent: Pair | string[], shown: Pair = sent as Pair, value?: null) => {
    const made = await make(OPTIONS[mode], value)
    typed(made)
    expect(made.sent()).toEqual(sent)
    expect(made.shown()).toEqual(shown)
    void made.done()
  }

  describe.each(['Enter', 'Tab'])('with %s', (key) => {
    it('one end typed into an empty pair is in the form alone', () => run((made) => made.put(made.start, '14:00', key, null), ['14:00', ''], ['14:00', ''], null))
    it('both ends typed in order', () => run((made) => made.both(['09:00', '12:00'], key), ['09:00', '12:00']))
    it('a pair that passes midnight typed into an empty pair', () => {
      const [sent, shown] = mode === 'refuse' ? [NONE, ['22:00', '06:00']] : [PAST_MIDNIGHT[mode].sent, PAST_MIDNIGHT[mode].sent]
      return run((made) => made.both(['22:00', '06:00'], key), sent as Pair, shown as Pair, null)
    })
    it('text that is no time stays, and the form sends neither end', async () => {
      const made = await make(OPTIONS[mode])
      made.put(made.start, '25:99', key, null)
      expect([made.sent(), made.shown(), made.line('error')]).toEqual([NONE, ['25:99', '17:30'], 'Use the format HH:mm'])
      expect(made.onchange).not.toHaveBeenCalled()
      await made.done()
    })
  })

  const enter = (made: Awaited<ReturnType<typeof make>>, then?: string) => {
    made.start.focus()
    if (then) made.start.click()
    made.start.value = '19:00'
    made.start.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    if (!then) return
    made.start.dispatchEvent(new KeyboardEvent('keydown', { key: then, bubbles: true, cancelable: true }))
    made.start.blur()
    flushSync()
  }
  const waiting = mode === 'overnight' ? ['19:00', '17:30'] : mode === 'refuse' ? NONE : OLD

  it('Escape after Enter drops the end that waits', () => run((made) => enter(made, 'Escape'), mode === 'overnight' ? ['19:00', '17:30'] : OLD))
  it('a submit while the typed end waits sends the old pair, or nothing where the shown pair is refused', () => run((made) => enter(made), waiting, ['19:00', '17:30']))
})
