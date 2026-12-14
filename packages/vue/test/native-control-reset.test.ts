import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { IAutoComplete, ICheckbox, IInput, IInputNumber, IRadio, ISelect, ITextarea } from '../src/index.ts'
import { NATIVE_CONTROL_RESET } from '../src/control-size.ts'

// A host page may style every native control from its base layer: @tailwindcss/forms gives each text input and
// textarea a 1px border, a 1rem font size and a ring on focus, and each checkbox and radio a border, a tick image
// and a ring. The element field draws its own box, so its native control must switch those off with utilities
// (a utility beats the base layer, with or without Tailwind's important mode).
const RESET = NATIVE_CONTROL_RESET.split(' ')

describe('native controls inside element fields', () => {
  it('names every base style a forms plugin sets on a native control', () => {
    expect(RESET).toEqual(expect.arrayContaining(['border-0', 'bg-none', 'text-[length:inherit]', 'focus:ring-0', 'focus:ring-offset-0']))
  })

  const CASES: Array<[name: string, component: unknown, selector: string, props?: Record<string, unknown>]> = [
    ['input', IInput, 'input'],
    ['password input', IInput, 'input', { type: 'password' }],
    ['search input', IInput, 'input', { type: 'search' }],
    ['textarea', ITextarea, 'textarea'],
    ['input number', IInputNumber, 'input'],
    ['select', ISelect, 'input', { options: [{ value: 1, label: 'One' }], showSearch: true }],
    ['auto complete', IAutoComplete, 'input', { options: [{ value: 'one' }] }],
    ['checkbox', ICheckbox, 'input'],
    ['radio', IRadio, 'input'],
  ]
  it.each(CASES)('%s switches the host base styles off', (_name, component, selector, props) => {
    const w = mount(component as never, { props: (props ?? {}) as never })
    const classes = w.get(selector).classes()
    for (const name of RESET) expect(classes, name).toContain(name)
    w.unmount()
  })
})
