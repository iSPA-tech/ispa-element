// @vitest-environment jsdom
import { flushSync, mount, unmount } from 'svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ITimeRangePicker } from '../src/index.ts'

// The behaviour matrix of the two options through the component: what is typed, what the form sends and what the page hears.

afterEach(() => void (document.body.innerHTML = ''))

const at = (hours: number) => new Date(2026, 11, 14, hours)
type Pair = [string, string]
const OLD: Pair = ['08:00', '17:30']

async function make(options: { autoSwap?: boolean; allowOvernight?: boolean }) {
  const onchange = vi.fn()
  const form = document.body.appendChild(document.createElement('form'))
  const value: [Date, Date] = [at(8), new Date(2026, 11, 14, 17, 30)]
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
type Result = { sent: Pair; shown?: Pair; hint?: string; error?: string }
const PAST_MIDNIGHT: Record<Mode, Result> = {
  released: { sent: ['06:00', '22:00'] },
  swap: { sent: ['06:00', '22:00'], hint: 'Swapped' },
  refuse: { sent: OLD, shown: ['22:00', '06:00'], error: 'The end is before the start' },
  overnight: { sent: ['22:00', '06:00'], hint: 'Next day' },
}
const ONE_END_OVER_OLD: Record<Mode, Result> = {
  released: { sent: ['17:30', '19:00'] },
  swap: { sent: ['17:30', '19:00'], hint: 'Swapped' },
  refuse: { sent: OLD, shown: ['19:00', '17:30'], error: 'The end is before the start' },
  overnight: { sent: ['19:00', '17:30'], hint: 'Next day' },
}

describe.each(Object.keys(OPTIONS) as Mode[])('ITimeRangePicker, %s', (mode) => {
  describe.each(['Enter', 'Tab'])('with %s', (key) => {
    const check = async (typed: (made: Awaited<ReturnType<typeof make>>) => void, { sent, shown = sent, hint = '', error = '' }: Result) => {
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
