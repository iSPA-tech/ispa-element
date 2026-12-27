import { cleanup, render } from '@testing-library/react'
import { createRef, type ComponentType, type Ref } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { IActionBar, IDatePicker, IRangePicker, ITimePicker, ITimeRangePicker } from '../src'

afterEach(cleanup)

const PICKERS: Record<string, ComponentType<{ ref?: Ref<HTMLInputElement> }>> = { IDatePicker, IRangePicker, ITimePicker, ITimeRangePicker }

describe('the ref of a picker', () => {
  it.each(Object.keys(PICKERS))('%s gives its first field, as a form that moves the focus to a wrong field needs', (name) => {
    const Picker = PICKERS[name]!
    const ref = createRef<HTMLInputElement>()
    const { container, unmount } = render(<Picker ref={ref} />)
    expect(ref.current).toBe(container.querySelector('input'))
    ref.current!.focus()
    expect(document.activeElement).toBe(ref.current)
    unmount()
    expect(ref.current).toBeNull()
  })
})

it('IActionBar still passes a ref on to its root', () => {
  const ref = createRef<HTMLDivElement>()
  const Bar = IActionBar as ComponentType<{ ref?: Ref<HTMLDivElement> }>
  const { container } = render(<Bar ref={ref} />)
  expect(ref.current).toBe(container.firstChild)
})
