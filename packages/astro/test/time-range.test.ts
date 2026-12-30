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
// A reset of a form redraws one turn later, while the window of the page is still there.
afterAll(async () => {
  await new Promise((done) => setTimeout(done, 10))
  vi.unstubAllGlobals()
})

// The first press in a form takes over a second in jsdom, and several times that on a busy machine: the same limit as the Svelte tests.
vi.setConfig({ testTimeout: 20_000 })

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
    expect(tag('refuse').querySelector('.ispa-picker__field').className).toContain('ispa-picker__field--noted-base')
    expect(tag('overnight').className).toContain('ispa-picker--h-base')
  })
})

describe.each([
  ['released', ['06:00', '22:00'], '', ''],
  ['swap', ['06:00', '22:00'], 'Swapped', ''],
  ['refuse', [], '', 'The end is before the start'],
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

const MODES = ['released', 'swap', 'refuse', 'overnight']
type Pair = [string, string]

/** The tag of one form, started again on the markup of the server with `from` and `to` as its values. */
const fresh = (mode: string, [from, to]: Pair) => {
  const el = tag(mode)
  const parent = el.parentNode
  el.remove()
  const natives = el.querySelectorAll('input')
  natives[0].value = from
  natives[1].value = to
  parent.append(el)
  const [start, end] = el.querySelectorAll('[role="combobox"]')
  const press = (input: any, key: string) => input.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  const put = (input: any, text: string, key: string, next: any) => {
    input.focus()
    input.value = text
    press(input, key)
    if (next) next.focus()
    else input.blur()
  }
  return {
    start, end, put, press,
    both: (pair: Pair, key: string) => {
      put(start, pair[0], key, end)
      put(end, pair[1], key, null)
    },
    expect: (sent: Pair | string[], shown: Pair = sent as Pair) => {
      expect([...new window.FormData(form(mode)).getAll('at')]).toEqual(sent)
      expect([start.value, end.value]).toEqual(shown)
    },
  }
}

describe.each(MODES)('the rest of the matrix, %s', (mode) => {
  const OLD: Pair = ['08:00', '17:30']
  const EMPTY: Pair = ['', '']
  const overnight = mode === 'overnight'

  describe.each(['Enter', 'Tab'])('with %s', (key) => {
    it('one end typed into an empty pair is in the form alone', () => {
      const made = fresh(mode, EMPTY)
      made.put(made.start, '14:00', key, null)
      made.expect(['14:00', ''])
    })
    it('one end typed past the old other end, then leaving', () => {
      const made = fresh(mode, OLD)
      made.put(made.start, '19:00', key, null)
      if (mode === 'refuse') made.expect([], ['19:00', '17:30'])
      else made.expect(overnight ? ['19:00', '17:30'] : ['17:30', '19:00'])
    })
    it('both ends typed in order, and both the same time', () => {
      for (const pair of [['09:00', '12:00'], ['09:00', '09:00']] as Pair[]) {
        const made = fresh(mode, OLD)
        made.both(pair, key)
        made.expect(pair)
      }
    })
    it('a pair that passes midnight typed into an empty pair', () => {
      const made = fresh(mode, EMPTY)
      made.both(['22:00', '06:00'], key)
      if (mode === 'refuse') made.expect([], ['22:00', '06:00'])
      else made.expect(overnight ? ['22:00', '06:00'] : ['06:00', '22:00'])
    })
    it('text that is no time stays, and the form sends neither end', () => {
      const made = fresh(mode, OLD)
      made.put(made.start, '25:99', key, null)
      made.expect([], ['25:99', '17:30'])
    })
  })

  it('a submit while the typed end waits sends the old pair, or nothing where the shown pair is refused, and Escape drops it', () => {
    const made = fresh(mode, OLD)
    made.start.focus()
    made.start.click()
    made.start.value = '19:00'
    made.press(made.start, 'Enter')
    made.expect(overnight ? ['19:00', '17:30'] : mode === 'refuse' ? [] : OLD, ['19:00', '17:30'])
    made.press(made.start, 'Escape')
    made.start.blur()
    made.expect(overnight ? ['19:00', '17:30'] : OLD)
  })
})
