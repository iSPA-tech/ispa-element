import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IToggleButton, type IToggleButtonProps } from '../src'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const mount = (props: IToggleButtonProps = {}) => {
  const errors = vi.spyOn(console, 'error')
  const view = render(
    <StrictMode>
      <IToggleButton label="Save post" {...props} />
    </StrictMode>,
  )
  return { ...view, errors }
}
const button = () => screen.getByRole('button', { name: /Save post/ })

describe('IToggleButton', () => {
  it('flips on a press, bursts for a moment and follows a new value of the page', () => {
    vi.useFakeTimers()
    const change = vi.fn()
    const { rerender, errors } = mount({ onChange: change })
    fireEvent.click(button())
    expect(change.mock.calls).toEqual([[true]])
    expect(button().getAttribute('aria-pressed')).toBe('true')
    expect(button().getAttribute('data-burst')).toBe('true')
    act(() => void vi.advanceTimersByTime(400))
    expect(button().getAttribute('data-burst')).toBe('false')
    const page = (pressed: boolean) => (
      <StrictMode>
        <IToggleButton label="Save post" pressed={pressed} onChange={change} />
      </StrictMode>
    )
    rerender(page(true))
    rerender(page(false))
    expect(button().getAttribute('aria-pressed')).toBe('false')
    expect(button().getAttribute('data-burst')).toBe('false')
    expect(errors).not.toHaveBeenCalled()
  })

  it('goes back when the page refuses the value later', () => {
    function Refusing() {
      const [saved, setSaved] = useState(false)
      return (
        <>
          <IToggleButton label="Save post" pressed={saved} onChange={setSaved} />
          <button type="button" onClick={() => setSaved(false)}>refuse</button>
        </>
      )
    }
    render(<Refusing />)
    fireEvent.click(button())
    fireEvent.click(screen.getByRole('button', { name: 'refuse' }))
    expect(button().getAttribute('aria-pressed')).toBe('false')
  })

  it('ignores a press while a save is in flight', () => {
    const change = vi.fn()
    mount({ loading: true, onChange: change })
    fireEvent.click(button())
    expect(change).not.toHaveBeenCalled()
    expect(button().getAttribute('aria-busy')).toBe('true')
    expect(button().getAttribute('aria-pressed')).toBe('false')
  })

  it('shows the count in its name and takes a size and an icon it does not have', () => {
    mount({ count: 0, size: 'huge', icon: 'constructor' })
    expect(screen.getByRole('button', { name: 'Save post0' })).toBe(button())
    expect(button().querySelector('.ispa-toggle-button__button--sm, .ispa-toggle-button__count')).not.toBeNull()
    expect(button().className).toContain('ispa-toggle-button__button--sm')
    expect(button().querySelector('path')!.getAttribute('d')).toMatch(/^M12 20\.5/)
  })
})
