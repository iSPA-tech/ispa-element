// @vitest-environment jsdom
import { flushSync, mount, unmount, type Component } from 'svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as element from '../src/index.ts'

// A browser that opens the page again puts values into the native controls and sends no event, so `bind:` does not hear of it. The whole of it is in
// packages/gate/src/browser-lifecycle.spec.ts.
const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
const at = (day: string) => new Date(`${day}T00:00:00`)
const native = <T extends Element = HTMLInputElement>(selector: string) => document.querySelector<T>(selector)!
const text = (value: string, selector = 'input') => () => void (native(selector).value = value)
const tick = (selector: string) => () => void (native(selector).checked = true)

const CASES: Array<[keyof typeof element, string, unknown, Record<string, unknown>, () => void, unknown]> = [
  ['IInput', 'value', 'Old', {}, text('Newer'), 'Newer'],
  ['ITextarea', 'value', 'Old', {}, text('Newer', 'textarea'), 'Newer'],
  ['IInputNumber', 'value', 1, {}, text('7'), 7],
  ['ICheckbox', 'checked', false, {}, tick('input'), true],
  ['ISwitch', 'checked', false, {}, tick('input'), true],
  ['IRadio', 'checked', false, {}, tick('input'), true],
  ['ICheckboxGroup', 'value', ['a'], { options }, tick('[value="b"]'), ['a', 'b']],
  ['IRadioGroup', 'value', 1, { options: [{ value: 1 }, { value: 2 }] }, tick('[value="2"]'), 2],
  ['IChipGroup', 'value', 'a', { options, label: 'Chip' }, tick('[value="b"]'), 'b'],
  ['IChipGroup', 'value', ['later', 'a'], { options, label: 'Chip', multiple: true }, tick('[value="b"]'), ['later', 'a', 'b']],
  ['ISegmented', 'value', 'a', { options }, tick('[value="b"]'), 'b'],
  ['ISlider', 'value', 20, {}, text('21'), 21],
  ['IRate', 'value', 2, {}, tick('[value="3"]'), 3],
  ['ISelect', 'value', 'a', { options }, text('b', 'select'), 'b'],
  ['IDatePicker', 'value', at('2026-01-15'), {}, text('2027-02-28'), at('2027-02-28')],
  ['IRangePicker', 'value', [at('2026-01-10'), at('2026-01-20')], {}, text('2026-01-25', 'input:not([role]):not([aria-label="Start date"])'), [at('2026-01-10'), at('2026-01-25')]],
  ['ITree', 'checked', ['later'], { items: [{ key: 'a', title: 'A' }], checkable: true }, tick('[value="a"]'), ['later', 'a']],
]
let mounted: object | undefined
afterEach(async () => {
  if (mounted) await unmount(mounted)
  Reflect.deleteProperty(document, 'readyState')
  document.body.innerHTML = ''
})

describe('a value that the browser put back', () => {
  it.each(CASES)('is taken over by the `bind:` of %s (%s)', async (name, key, first, more, put, next) => {
    Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'interactive' })
    let held = $state.raw(first)
    const onchange = vi.fn()
    const props = { ...more, onchange, get [key]() { return held }, set [key](value: unknown) { held = value } }
    mounted = mount(element[name] as Component<Record<string, unknown>>, { target: document.body, props })
    flushSync()
    window.dispatchEvent(new Event('pageshow'))
    await new Promise((resolve) => setTimeout(resolve))
    // Nothing was put back: the page has the very value that it gave.
    expect(held).toBe(first)
    await unmount(mounted)
    mounted = mount(element[name] as Component<Record<string, unknown>>, { target: document.body, props })
    flushSync()
    put()
    window.dispatchEvent(new Event('pageshow'))
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(held).toEqual(next)
    // Nobody changed anything now, so a page that sends the form at every change does not send it.
    expect(onchange).not.toHaveBeenCalled()
  })
})

const A = [{ value: 'a', label: 'A' }]
const box = (key: string, children?: unknown[]) => ({ key, title: key, children })
/** What the page gives, what it gives a moment later, and the value: the control cannot show it at first, or not at all, or shows it in another way. */
const KEPT: Array<[string, keyof typeof element, string, unknown, Record<string, unknown>, Record<string, unknown>]> = [
  ['late options', 'ISelect', 'value', 'b', { options: [] }, { options }],
  ['late options after others', 'ISelect', 'value', 'b', { options: A }, { options }],
  ['late options', 'ISelect', 'value', ['b', 'a'], { options: [], multiple: true }, { options }],
  ['late options', 'ICheckboxGroup', 'value', ['b'], { options: [] }, { options }],
  ['late options', 'IChipGroup', 'value', 'b', { options: [], label: 'Chip' }, { options }],
  ['late options', 'IChipGroup', 'value', ['b', 'a'], { options: [], label: 'Chip', multiple: true }, { options }],
  ['late options', 'IRadioGroup', 'value', 'b', { options: [] }, { options }],
  ['late options', 'ISegmented', 'value', 'b', { options: A }, { options }],
  ['late nodes', 'ITree', 'checked', ['b', 'a'], { items: [], checkable: true }, { items: [box('a'), box('b')] }],
  ['nodes that go', 'ITree', 'checked', ['b', 'a'], { items: [box('a'), box('b')], checkable: true }, { items: [] }],
  ['a late limit', 'ISlider', 'value', 500, { max: 100 }, { max: 1000 }],
  ['late stars', 'IRate', 'value', 4, { count: 3 }, { count: 5 }],
  ['a value that is no option', 'ISelect', 'value', 'gone', { options }, {}],
  ['a value that is no option', 'ISelect', 'value', ['gone', 'b', 'a'], { options, multiple: true }, {}],
  ['a value that is no option', 'ICheckboxGroup', 'value', ['a', 'gone'], { options }, {}],
  ['a value that is no option', 'IChipGroup', 'value', 'gone', { options, label: 'Chip' }, {}],
  ['a value that is no option', 'IRadioGroup', 'value', 'gone', { options }, {}],
  ['a value over the limit', 'ISlider', 'value', 500, { max: 100 }, {}],
  ['a value between the steps', 'ISlider', 'value', 5.5, {}, {}],
  ['a time of the day', 'IDatePicker', 'value', new Date('2026-01-15T10:30:12'), {}, {}],
  ['line ends of a form', 'ITextarea', 'value', 'one\r\ntwo', {}, {}],
  ['two lines in a field of one', 'IInput', 'value', 'one\ntwo', {}, {}],
  ['no value', 'IInput', 'value', null, {}, {}],
  ['a parent', 'ITree', 'checked', ['p'], { items: [box('p', [box('c'), box('d')])], checkable: true }, {}],
]
describe('a value that nobody changed', () => {
  it.each(KEPT)('stays with %s: %s (%s %j)', async (_, name, key, first, more, then) => {
    Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'interactive' })
    let held = $state.raw(first)
    let given = $state.raw(more)
    const wrote = vi.fn()
    const all = new Proxy({} as Record<string, unknown>, {
      get: (_, own) => (own === key ? held : given[own as string]),
      set: (_, own, value) => (own === key && (wrote(value), (held = value)), true),
      has: (_, own) => own === key || own in given,
      ownKeys: () => [key, ...Object.keys({ ...more, ...then })],
      getOwnPropertyDescriptor: (_, own) => (own === key ? { configurable: true, enumerable: true, get: () => held, set: (value: unknown) => (wrote(value), (held = value)) } : { configurable: true, enumerable: true, get: () => given[own as string] }),
    })
    mounted = mount(element[name] as Component<Record<string, unknown>>, { target: document.body, props: all })
    flushSync()
    // The tags of the library take the markup over, and the first look comes.
    await new Promise((resolve) => setTimeout(resolve, 60))
    given = { ...more, ...then }
    flushSync()
    await new Promise((resolve) => setTimeout(resolve, 20))
    window.dispatchEvent(new Event('pageshow'))
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(held).toEqual(first)
    expect(wrote).not.toHaveBeenCalled()
  })

  it('keeps the order and the values without an option when the browser put another box on', async () => {
    Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'interactive' })
    let held = $state.raw(['gone', 'b', 'a'])
    const three = [...options, { value: 'c', label: 'C' }]
    mounted = mount(element.ICheckboxGroup as unknown as Component<Record<string, unknown>>, { target: document.body, props: { options: three, get value() { return held }, set value(next) { held = next } } })
    flushSync()
    native('[value="c"]').checked = true
    native('[value="b"]').checked = false
    window.dispatchEvent(new Event('pageshow'))
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(held).toEqual(['gone', 'a', 'c'])
  })
})
