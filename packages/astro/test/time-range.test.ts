// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
// @ts-ignore jsdom comes without types; the one value taken from it is a Document.
import { JSDOM } from 'jsdom'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import TimeRange from './pages/time-range.astro'

// The two options of the time range through the component: the markup it writes, and then that markup with the script of the page.

const page: string = await (await AstroContainer.create()).renderToString(TimeRange)
const dom = new JSDOM(page, { url: 'http://localhost/' })
const { window } = dom
const { document } = window

beforeAll(async () => {
  // What the script of the page finds in a browser: everything of the window that Node does not have, and the events of the window.
  const own = Object.getOwnPropertyNames(window).filter((name) => !(name in globalThis))
  for (const name of [...own, 'Event', 'CustomEvent', 'FormData', 'AbortController', 'AbortSignal']) vi.stubGlobal(name, (window as any)[name])
  // jsdom has no popovers: the same stand-ins as the tests of the script use.
  await import('../../html/test/setup.ts')
  await import('@ispa-tech/element-html')
})
afterAll(() => vi.unstubAllGlobals())

const form = (mode: string) => document.getElementById(mode) as any
const tag = (mode: string) => form(mode).querySelector('ispa-picker')

describe('the markup', () => {
  it('writes the options on the tag and never on the inputs', () => {
    const attributes = (mode: string) => [tag(mode).getAttribute('auto-swap'), tag(mode).getAttribute('allow-overnight')]
    expect(['released', 'swap', 'refuse', 'overnight'].map(attributes)).toEqual([[null, null], ['true', null], ['false', null], ['false', '']])
    expect(/<input[^>]*(auto-?swap|allow-?overnight)/i.test(page)).toBe(false)
  })
  it('gives the refusing field room for the reason under it', () => {
    expect(tag('released').className).toContain('ispa-picker--h-base')
    expect(tag('refuse').className).toContain('ispa-picker--noted-base')
    expect(tag('overnight').className).toContain('ispa-picker--h-base')
  })
})

describe.each([
  ['released', ['06:00', '22:00'], '', ''],
  ['swap', ['06:00', '22:00'], 'Swapped', ''],
  ['refuse', ['08:00', '17:30'], '', 'The end is before the start'],
  ['overnight', ['22:00', '06:00'], 'Next day', ''],
])('a pair that passes midnight, %s', (mode, sent, hint, error) => {
  it.each(['Enter', 'Tab'])('typed with %s', (key) => {
    form(mode).reset()
    const [start, end] = form(mode).querySelectorAll('[role="combobox"]')
    const put = (input: any, text: string, next: any) => {
      input.focus()
      input.value = text
      input.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      if (next) next.focus()
      else input.blur()
    }
    // The order that the pair before left behind goes first.
    put(start, '08:00', end)
    put(end, '17:30', null)
    put(start, '22:00', end)
    put(end, '06:00', null)
    expect([...new window.FormData(form(mode)).getAll('at')]).toEqual(sent)
    const line = (part: string) => form(mode).querySelector(`[data-part="${part}"]`)?.textContent ?? ''
    expect([line('hint'), line('error')]).toEqual([hint, error])
  })
})
