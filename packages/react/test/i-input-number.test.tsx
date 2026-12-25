import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IInputNumber, type IInputNumberProps } from '../src'

let errors: unknown[][] = []
const spy = () => vi.spyOn(console, 'error').mockImplementation((...args) => void errors.push(args))
spy()
afterEach(() => {
  cleanup()
  expect(errors).toEqual([])
  errors = []
  vi.restoreAllMocks()
  spy()
})

const onChange = vi.fn()
function Held({ initial = null, ...props }: IInputNumberProps & { initial?: number | null }) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <StrictMode>
      <IInputNumber aria-label="Amount" {...props} value={value} onChange={(next) => (setValue(next), onChange(next))} />
      <button onClick={() => setValue(null)}>reset</button>
    </StrictMode>
  )
}
const field = () => screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Amount' })
const type = (text: string) => {
  fireEvent.focus(field())
  fireEvent.change(field(), { target: { value: text } })
}
const last = () => onChange.mock.lastCall?.[0]
afterEach(() => onChange.mockClear())

describe('IInputNumber', () => {
  it('reports typed text in range, and clamps and rounds on leaving', () => {
    render(<Held initial={1} min={0} max={10} precision={2} />)
    expect(field().value).toBe('1.00')
    type('3.14159')
    expect(last()).toBe(3.14)
    expect(field().value).toBe('3.14159')
    fireEvent.change(field(), { target: { value: '250' } })
    expect(last()).toBe(3.14)
    fireEvent.blur(field())
    expect(last()).toBe(10)
    expect(field().value).toBe('10.00')
    type('abc')
    fireEvent.blur(field())
    expect(field().value).toBe('10.00')
  })

  it('settles on Enter', () => {
    const onPressEnter = vi.fn()
    render(<Held initial={4} max={9} onPressEnter={onPressEnter} />)
    type('40')
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect(last()).toBe(9)
    expect(field().value).toBe('9')
    expect(onPressEnter).toHaveBeenCalledOnce()
  })

  it('steps with the arrows and the buttons, and stops at the ends', () => {
    const onStep = vi.fn()
    render(<Held initial={5} min={0} max={20} step={5} onStep={onStep} />)
    fireEvent.keyDown(field(), { key: 'ArrowUp' })
    fireEvent.keyDown(field(), { key: 'ArrowUp', shiftKey: true })
    expect(onChange.mock.calls).toEqual([[10], [20]])
    const up = screen.getByRole<HTMLButtonElement>('button', { name: 'Increase' })
    expect(up.disabled).toBe(true)
    expect(up.tabIndex).toBe(-1)
    fireEvent.click(screen.getByRole('button', { name: 'Decrease' }))
    expect(onStep).toHaveBeenLastCalledWith(15, { offset: 5, type: 'down' })
    expect(field().value).toBe('15')
  })

  it('shows the formatted value, reads it back with the parser, and follows a reset while focused', () => {
    render(<Held initial={1250000} formatter={(v) => `${v.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} đ`} parser={(t) => t.replace(/[^\d.-]/g, '')} />)
    expect(field().value).toBe('1,250,000 đ')
    type('2,000 đ')
    expect(last()).toBe(2000)
    fireEvent.click(screen.getByText('reset'))
    expect(field().value).toBe('')
    fireEvent.blur(field())
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('edits the plain number with a formatter and no parser', () => {
    render(<Held initial={40} formatter={(v) => `${v}%`} />)
    fireEvent.focus(field())
    expect(field().value).toBe('40')
    fireEvent.blur(field())
    expect(field().value).toBe('40%')
  })

  it('readOnly and keyboard={false} keep the value', () => {
    const { unmount } = render(<Held initial={1} readOnly />)
    fireEvent.keyDown(field(), { key: 'ArrowUp' })
    expect(screen.queryByRole('button', { name: 'Increase' })).toBeNull()
    unmount()
    render(<Held initial={1} keyboard={false} />)
    fireEvent.keyDown(field(), { key: 'ArrowUp' })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('has its range and error on the input, and a width of the page replaces the default', () => {
    render(<Held initial={4} min={1} status="error" size="huge" className="w-full" />)
    expect(field().getAttribute('aria-valuemin')).toBe('1')
    expect(field().getAttribute('aria-valuemax')).toBeNull()
    expect(field().getAttribute('aria-invalid')).toBe('true')
    const root = field().closest<HTMLElement>('[data-size]')!
    expect(root.dataset.size).toBe('base')
    expect(root.className).toContain('ispa-input-number--error')
    expect(root.className).not.toContain('--sized')
  })
})
