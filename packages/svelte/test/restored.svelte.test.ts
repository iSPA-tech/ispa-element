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
