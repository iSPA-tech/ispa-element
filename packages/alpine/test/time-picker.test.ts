import Alpine from 'alpinejs'
import { afterEach, describe, expect, it } from 'vitest'
import { ispaTimePicker } from '../src/time-picker.ts'
import { flush, mount } from './alpine.ts'

// The coordinator registers the component in the plugin; the test registers it itself so it does not depend on that.
Alpine.data('ispaTimePicker', ispaTimePicker)

afterEach(() => {
  document.body.innerHTML = ''
})

const CLASSES = 'data-cls-option="option" data-cls-option-selected="opt-sel" data-cls-column="column" data-cls-active-input="active"'
const LABELS = 'data-label-hour="Hour" data-label-minute="Minute" data-label-second="Second" data-label-period="AM or PM"'

const panel = `
  <div id="t1" data-part="panel" role="dialog" hidden ${CLASSES} ${LABELS}>
    <div data-part="time"></div>
    <div data-part="footer"><button type="button" data-part="now">Now</button><button type="button" data-part="ok">OK</button></div>
  </div>`

function single(config: Record<string, unknown>, text = '') {
  const json = JSON.stringify({ format: 'HH:mm:ss', valueFormat: 'HH:mm:ss', value: text || null, allowClear: true, ...config })
  return `<span x-data='ispaTimePicker(${json})'><span data-part="field"><input data-part="input" type="text" name="at" value="${text}" /><button data-part="clear" type="button" hidden></button><svg data-part="icon"></svg></span>${panel}</span>`
}
function pair(config: Record<string, unknown>) {
  const json = JSON.stringify({ range: true, format: 'HH:mm', valueFormat: 'HH:mm', value: null, allowClear: true, ...config })
  return `<span x-data='ispaTimePicker(${json})'><span data-part="field"><input data-part="start" type="text" name="open[0]" value="" /><input data-part="end" type="text" name="open[1]" value="" /><button data-part="clear" type="button" hidden></button><svg data-part="icon"></svg></span>${panel}</span>`
}

const column = (host: HTMLElement, name: string) => host.querySelector<HTMLElement>(`[role="listbox"][data-column="${name}"]`)!
const values = (host: HTMLElement, name: string) => [...column(host, name).querySelectorAll<HTMLElement>('[role="option"]')].map((el) => el.dataset.value)
const choose = async (host: HTMLElement, name: string, value: string) => {
  column(host, name).querySelector<HTMLElement>(`[role="option"][data-value="${value}"]`)!.click()
  await flush()
}
const hidden = (host: HTMLElement) => [...host.querySelectorAll<HTMLInputElement>('input[type="hidden"]')]
const key = (target: Element, name: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))

describe('ispaTimePicker', () => {
  it('OK is disabled while there is no time to confirm, and enabled once one is chosen', async () => {
    const host = await mount(single({ hourStep: 6, minuteStep: 15, secondStep: 30 }))
    host.querySelector<HTMLInputElement>('input')!.click()
    await flush()
    const ok = host.querySelector<HTMLButtonElement>('[data-part="ok"]')!
    expect(ok.disabled).toBe(true)
    await choose(host, 'hour', '6')
    await choose(host, 'minute', '15')
    expect(ok.disabled).toBe(false)
  })

  it('in a range OK stays disabled until the start is chosen, and again for an empty end', async () => {
    const host = await mount(pair({}))
    host.querySelector<HTMLInputElement>('input')!.click()
    await flush()
    const ok = host.querySelector<HTMLButtonElement>('[data-part="ok"]')!
    expect(ok.disabled).toBe(true)
    await choose(host, 'hour', '8')
    await choose(host, 'minute', '30')
    expect(ok.disabled).toBe(false)
    ok.click()
    await flush()
    // The end is now the field being chosen, and it is empty.
    expect(ok.disabled).toBe(true)
  })

  it('time columns step by minuteStep', async () => {
    const host = await mount(single({ hourStep: 6, minuteStep: 15, secondStep: 30 }))
    host.querySelector<HTMLInputElement>('input')!.click()
    await flush()
    expect(values(host, 'hour')).toEqual(['0', '6', '12', '18'])
    expect(values(host, 'minute')).toEqual(['0', '15', '30', '45'])
    expect(values(host, 'second')).toEqual(['0', '30'])
    expect(column(host, 'minute').getAttribute('aria-label')).toBe('Minute')

    await choose(host, 'hour', '6')
    await choose(host, 'minute', '15')
    host.querySelector<HTMLElement>('[data-part="ok"]')!.click()
    await flush()
    expect(host.querySelector<HTMLInputElement>('input[type="text"]')!.value).toBe('06:15:00')
    expect(hidden(host)[0]!.name).toBe('at')
    expect(hidden(host)[0]!.value).toBe('06:15:00')
    expect(host.querySelector<HTMLElement>('[data-part="panel"]')!.hidden).toBe(true)
  })

  it('shows only the columns the format names, and the AM or PM column on a 12 hour clock', async () => {
    const host = await mount(single({ format: 'hh:mm A', valueFormat: 'HH:mm' }))
    host.querySelector<HTMLInputElement>('input')!.click()
    await flush()
    expect(host.querySelectorAll('[role="listbox"]')).toHaveLength(3)
    expect(values(host, 'hour')).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'])
    await choose(host, 'hour', '3')
    await choose(host, 'minute', '5')
    await choose(host, 'period', 'PM')
    host.querySelector<HTMLElement>('[data-part="ok"]')!.click()
    await flush()
    expect(host.querySelector<HTMLInputElement>('input[type="text"]')!.value).toBe('03:05 PM')
    expect(hidden(host)[0]!.value).toBe('15:05')
  })

  it('arrows move inside a column and between columns, Enter chooses', async () => {
    const host = await mount(single({ format: 'HH:mm', valueFormat: 'HH:mm' }, '10:30'))
    const input = host.querySelector<HTMLInputElement>('input')!
    input.click()
    await flush()
    key(input, 'ArrowDown')
    await flush()
    expect((document.activeElement as HTMLElement).dataset.value).toBe('10')
    key(document.activeElement!, 'ArrowDown')
    expect((document.activeElement as HTMLElement).dataset.value).toBe('11')
    key(document.activeElement!, 'ArrowRight')
    expect((document.activeElement as HTMLElement).dataset.value).toBe('30')
    key(document.activeElement!, 'ArrowUp')
    expect((document.activeElement as HTMLElement).dataset.value).toBe('29')
    key(document.activeElement!, 'Enter')
    await flush()
    expect(column(host, 'minute').querySelector('[aria-selected="true"]')!.getAttribute('data-value')).toBe('29')
  })

  it('range swaps the pair when the end is before the start', async () => {
    const host = await mount(pair({}))
    const [start, end] = [...host.querySelectorAll<HTMLInputElement>('input[type="text"]')]
    start!.click()
    await flush()
    await choose(host, 'hour', '18')
    await choose(host, 'minute', '0')
    host.querySelector<HTMLElement>('[data-part="ok"]')!.click()
    await flush()
    // OK on the start moves to the end.
    expect(host.querySelector<HTMLElement>('[data-part="panel"]')!.hidden).toBe(false)
    expect(start!.value).toBe('18:00')
    await choose(host, 'hour', '9')
    await choose(host, 'minute', '30')
    host.querySelector<HTMLElement>('[data-part="ok"]')!.click()
    await flush()
    expect(host.querySelector<HTMLElement>('[data-part="panel"]')!.hidden).toBe(true)
    expect(start!.value).toBe('09:30')
    expect(end!.value).toBe('18:00')
    expect(hidden(host).map((el) => [el.name, el.value])).toEqual([['open[0]', '09:30'], ['open[1]', '18:00']])
  })

  it('typing a time commits it and text that does not fit goes back', async () => {
    const host = await mount(single({ format: 'HH:mm', valueFormat: 'HH:mm' }, '10:30'))
    const input = host.querySelector<HTMLInputElement>('input')!
    input.value = '07:45'
    key(input, 'Enter')
    await flush()
    expect(hidden(host)[0]!.value).toBe('07:45')
    input.value = '25:99'
    key(input, 'Enter')
    await flush()
    expect(input.value).toBe('07:45')
  })
})

it('a time range is chosen by keyboard only, and typed field by field', async () => {
  const host = await mount(pair({}))
  const [start, end] = [...host.querySelectorAll<HTMLInputElement>('input[data-part="start"], input[data-part="end"]')] as [HTMLInputElement, HTMLInputElement]
  const press = (name: string) => key(document.activeElement!, name)
  start.focus()
  press('ArrowDown')
  await flush()
  for (const times of [2, 3]) {
    expect((document.activeElement as HTMLElement).parentElement!.dataset.column).toBe('hour')
    for (let i = 0; i < times; i++) press('ArrowDown')
    press('Enter')
    press('Tab')
    press('Tab') // from the minutes to Now
    press('Tab')
    expect((document.activeElement as HTMLElement).dataset.part).toBe('ok')
    ;(document.activeElement as HTMLElement).click()
    await flush()
  }
  expect(hidden(host).map((h) => h.value)).toEqual(['02:00', '03:00'])
  host.remove()

  const typed = await mount(pair({}))
  const [from, to] = [...typed.querySelectorAll<HTMLInputElement>('input[data-part="start"], input[data-part="end"]')] as [HTMLInputElement, HTMLInputElement]
  from.value = '08:00'
  from.dispatchEvent(new FocusEvent('blur', { relatedTarget: to }))
  expect(from.value).toBe('08:00')
  to.value = '17:30'
  to.dispatchEvent(new FocusEvent('blur'))
  expect(hidden(typed).map((h) => h.value)).toEqual(['08:00', '17:30'])
  expect(end.isConnected).toBe(false)
})

// The contract: an end before the start is refused and said, unless the page asks for the swap or for an end on the next day.
describe('a time range with the end before the start', () => {
  const lines = '<span data-part="hint" data-label-next-day="Next day" data-label-swapped="Swapped"></span><span id="t1-error" data-part="error" data-label-order="The end is before the start"></span>'
  const mountPair = async (config: Record<string, unknown>) => {
    const host = await mount(pair(config).replace(/<\/span>$/, `${lines}</span>`))
    const [start, end] = [...host.querySelectorAll<HTMLInputElement>('input[type="text"]')] as [HTMLInputElement, HTMLInputElement]
    const changes: unknown[] = []
    host.addEventListener('change', (event) => event instanceof CustomEvent && changes.push(event.detail))
    const type = async (input: HTMLInputElement, text: string) => {
      input.value = text
      key(input, 'Enter')
      await flush()
    }
    const line = (name: string) => host.querySelector<HTMLElement>(`[data-part="${name}"]`)!.textContent
    return { host, start, end, changes, type, line, posted: () => hidden(host).map((el) => el.value) }
  }

  it('with autoSwap false stays in the fields, is marked with the reason, and is not posted', async () => {
    const { host, start, end, changes, type, line, posted } = await mountPair({ autoSwap: false, value: ['08:00', '17:30'] })
    await type(end, '07:00')
    expect(changes).toEqual([])
    expect([start.value, end.value]).toEqual(['08:00', '07:00'])
    expect(posted()).toEqual(['08:00', '17:30'])
    expect([start.getAttribute('aria-invalid'), end.getAttribute('aria-invalid')]).toEqual([null, 'true'])
    expect(line('error')).toBe('The end is before the start')
    end.click()
    await flush()
    const ok = host.querySelector<HTMLButtonElement>('[data-part="ok"]')!
    expect(ok.disabled).toBe(true)
    await choose(host, 'hour', '9')
    expect(ok.disabled).toBe(false)
    ok.click()
    await flush()
    expect(posted()).toEqual(['08:00', '09:00'])
    expect(end.getAttribute('aria-invalid')).toBeNull()
    expect(line('error')).toBe('')
  })

  it('with autoSwap swaps and says so', async () => {
    const { end, type, line, posted } = await mountPair({ autoSwap: true, value: ['08:00', '17:30'] })
    await type(end, '07:00')
    expect(posted()).toEqual(['07:00', '08:00'])
    expect(line('hint')).toBe('Swapped')
  })

  it('with allowOvernight keeps the two as entered, says "Next day" and wins over autoSwap', async () => {
    const { start, type, line, posted } = await mountPair({ allowOvernight: true, autoSwap: true, value: ['08:00', '17:30'] })
    expect(line('hint')).toBe('')
    await type(start, '22:00')
    expect(posted()).toEqual(['22:00', '17:30'])
    expect(line('hint')).toBe('Next day')
  })
})
