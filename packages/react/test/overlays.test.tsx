import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { IDrawer, IPopover } from '../src'

// jsdom has no modal dialogs.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new Event('close')) }
})
beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const pass = (ms: number) => act(async () => void vi.advanceTimersByTime(ms))
const escape = () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })

describe('IDrawer', () => {
  const log = vi.fn()
  beforeEach(() => void log.mockClear())
  function Page({ hold = false, ...rest }: { hold?: boolean } & Partial<Parameters<typeof IDrawer>[0]>) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>Open</button>
        <IDrawer title="Edit" {...rest} open={open} onClose={() => (log('close'), !hold && setOpen(false))} onAfterOpenChange={(now) => log(now)}>
          <input aria-label="Name" />
        </IDrawer>
      </>
    )
  }
  const opener = () => screen.getByRole('button', { name: 'Open' })
  const openIt = () => (opener().focus(), fireEvent.click(opener()))
  const dialog = () => document.querySelector('dialog')

  it('opens once under StrictMode, locks the page, and gives the focus back on Escape', async () => {
    render(<StrictMode><Page /></StrictMode>)
    expect(dialog()).toBeNull()
    openIt()
    expect(dialog()!.open).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')
    escape()
    await pass(1)
    expect(dialog()!.open).toBe(false)
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(opener())
    expect(log.mock.calls.flat().filter((entry) => entry === 'close')).toHaveLength(1)
    expect(log.mock.lastCall).toEqual([false])
  })

  it('closes from the dark area only when the press started there', () => {
    render(<Page />)
    openIt()
    fireEvent.mouseDown(screen.getByRole('textbox'))
    fireEvent.click(document.querySelector('[data-mask]')!)
    expect(dialog()!.open).toBe(true)
    fireEvent.mouseDown(document.querySelector('[data-mask]')!)
    fireEvent.click(document.querySelector('[data-mask]')!)
    expect(dialog()!.open).toBe(false)
  })

  it('stays open while the page keeps it open, even when the browser closed it', async () => {
    render(<Page hold />)
    openIt()
    act(() => dialog()!.close())
    await pass(1)
    expect(log).toHaveBeenCalledWith('close')
    expect(dialog()!.open).toBe(true)
  })

  it('keeps the content while closed, or drops it with destroyOnClose', () => {
    const { rerender } = render(<Page />)
    openIt()
    escape()
    expect(document.querySelector('input')).not.toBeNull()
    rerender(<Page destroyOnClose />)
    expect(document.querySelector('input')).toBeNull()
  })

  it('lets the page go when it is taken out while open', () => {
    const { unmount } = render(<StrictMode><Page /></StrictMode>)
    openIt()
    unmount()
    expect(document.body.style.overflow).toBe('')
    expect(dialog()).toBeNull()
  })
})

describe('IPopover', () => {
  it('opens on hover after a moment, stays while the pointer is on the panel, and closes after it left', async () => {
    render(<IPopover title="Columns" content="Choose"><button type="button">Hover</button></IPopover>)
    fireEvent.mouseEnter(screen.getByRole('button').parentElement!)
    expect(screen.queryByRole('dialog')).toBeNull()
    await pass(100)
    const panel = screen.getByRole('dialog', { name: 'Columns' })
    fireEvent.mouseLeave(screen.getByRole('button').parentElement!)
    fireEvent.mouseEnter(panel)
    await pass(500)
    expect(screen.queryByRole('dialog')).not.toBeNull()
    fireEvent.mouseLeave(panel)
    await pass(100)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens on click, tells assistive technology, and closes on Escape and a press outside', () => {
    const changed = vi.fn()
    render(<StrictMode><IPopover trigger="click" onOpenChange={changed} content="Choose"><button type="button">Click</button></IPopover></StrictMode>)
    const button = screen.getByRole('button')
    expect(button.getAttribute('aria-haspopup')).toBe('dialog')
    button.focus()
    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    escape()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(button)
    fireEvent.click(button)
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(changed.mock.calls.flat()).toEqual([true, false, true, false])
  })

  it('leaves the state to the page when `open` is given', () => {
    const changed = vi.fn()
    render(<IPopover trigger="click" open={false} onOpenChange={changed} content="Choose"><button type="button">Click</button></IPopover>)
    fireEvent.click(screen.getByRole('button'))
    expect(changed).toHaveBeenCalledWith(true)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('puts the panel into the open dialog its trigger is in', () => {
    render(<dialog open><IPopover open content="Choose"><button type="button">In a dialog</button></IPopover></dialog>)
    expect(screen.getByText('Choose').closest('dialog')).not.toBeNull()
  })
})
