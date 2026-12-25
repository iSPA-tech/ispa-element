import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ITooltip, type ITooltipProps } from '../src'

let errors: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  errors = vi.spyOn(console, 'error')
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  expect(errors).not.toHaveBeenCalled()
  vi.restoreAllMocks()
  vi.useRealTimers()
})
const pass = (ms: number) => act(async () => void vi.advanceTimersByTime(ms))
const tip = () => screen.queryByRole('tooltip')
const escape = () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
const focus = (el: HTMLElement) => act(async () => el.focus())
const blur = (el: HTMLElement) => act(async () => el.blur())

function Page(props: ITooltipProps) {
  return (
    <StrictMode>
      <ITooltip title="Hint" {...props} />
    </StrictMode>
  )
}

describe('ITooltip', () => {
  it('opens on hover after the delay, stays while the pointer is on it, then closes', async () => {
    const onOpenChange = vi.fn()
    render(<Page onOpenChange={onOpenChange} mouseEnterDelay={0.5}><button type="button">Go</button></Page>)
    fireEvent.mouseEnter(screen.getByRole('button'))
    await pass(499)
    expect(tip()).toBeNull()
    await pass(1)
    expect(tip()!.textContent).toBe('Hint')
    fireEvent.mouseLeave(screen.getByRole('button'))
    fireEvent.mouseEnter(tip()!)
    await pass(500)
    expect(tip()).not.toBeNull()
    fireEvent.mouseLeave(tip()!)
    await pass(100)
    expect(tip()).toBeNull()
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  })
  it('describes the focusable element inside a wrapping widget, keeping what described it', async () => {
    render(
      <Page>
        <div>
          <label>Name</label>
          <input aria-label="Name" aria-describedby="own" />
        </div>
      </Page>,
    )
    const input = screen.getByRole('textbox')
    await focus(input)
    expect(input.getAttribute('aria-describedby')).toBe(`own ${tip()!.id}`)
    escape()
    expect(tip()).toBeNull()
    expect(document.activeElement).toBe(input)
    expect(input.getAttribute('aria-describedby')).toBe('own')
  })
  it('stands in for a disabled control, also one that is disabled later', async () => {
    function Widget() {
      const [off, setOff] = useState(false)
      return (
        <div>
          <button type="button" disabled={off} onClick={() => setOff(true)}>Delete</button>
        </div>
      )
    }
    render(<Page><Widget /></Page>)
    const button = screen.getByRole('button')
    expect(document.querySelector('[data-part="trigger"]')).toBeNull()
    await act(async () => void fireEvent.click(button))
    const wrapper = document.querySelector<HTMLElement>('[data-part="trigger"]')!
    expect(wrapper.tabIndex).toBe(0)
    expect(wrapper.className).toBe('ispa-tooltip__stand')
    await focus(wrapper)
    expect(wrapper.getAttribute('aria-describedby')).toBe(tip()!.id)
    await blur(wrapper)
    await pass(100)
    expect(tip()).toBeNull()
    expect(wrapper.hasAttribute('aria-describedby')).toBe(false)
  })
  it('is controlled by open, and shows nothing without a title', () => {
    const { rerender } = render(<Page open><button type="button">Go</button></Page>)
    expect(tip()!.parentElement).toBe(document.body)
    expect(screen.getByRole('button').getAttribute('aria-describedby')).toBe(tip()!.id)
    rerender(<Page open={false}><button type="button">Go</button></Page>)
    expect(tip()).toBeNull()
    rerender(<Page open title=""><button type="button">Go</button></Page>)
    expect(tip()).toBeNull()
  })
  it('goes into the open dialog of its trigger', () => {
    render(
      <dialog open>
        <ITooltip title="Hint" open>
          <button type="button">Go</button>
        </ITooltip>
      </dialog>,
    )
    expect(tip()!.parentElement!.tagName).toBe('DIALOG')
  })
})
