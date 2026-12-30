// @vitest-environment jsdom
import { flushSync, mount, unmount } from 'svelte'
import { afterEach, expect, it, vi } from 'vitest'
import { ITimeRangePicker } from '../src/index.ts'
// The components load this script when they mount. Loaded here first, no case has to wait for the disk.
import '@ispa-tech/element-html'

afterEach(() => void (document.body.innerHTML = ''))

const at = (hours: number) => new Date(2026, 11, 14, hours)

it.each(['Enter', 'Tab'])('ITimeRangePicker keeps both times of a new range typed over an old one with %s', async (key) => {
  const onchange = vi.fn()
  const props = $state({ value: [at(8), at(10)], onchange })
  const picker = mount(ITimeRangePicker, { target: document.body, props: props as never })
  flushSync()
  await vi.waitFor(() => expect(document.querySelectorAll('[role="combobox"]')).toHaveLength(2))
  const [start, end] = [...document.querySelectorAll<HTMLInputElement>('[role="combobox"]')] as [HTMLInputElement, HTMLInputElement]
  const put = (input: HTMLInputElement, text: string, next: HTMLInputElement | null) => {
    input.focus()
    input.value = text
    input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    if (next) next.focus()
    else input.blur()
    flushSync()
  }
  put(start, '14:00', end)
  expect([start.value, end.value]).toEqual(['14:00', '10:00'])
  expect(onchange).not.toHaveBeenCalled()
  put(end, '16:00', null)
  expect(onchange.mock.lastCall![0].map((date: Date) => date.getHours())).toEqual([14, 16])
  expect([start.value, end.value]).toEqual(['14:00', '16:00'])
  void unmount(picker)
})
