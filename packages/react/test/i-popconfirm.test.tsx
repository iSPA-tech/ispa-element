import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IPopconfirm, type IPopconfirmProps } from '../src'

const errors = vi.spyOn(console, 'error')
beforeEach(() => void errors.mockClear())
afterEach(() => {
  cleanup()
  expect(errors).not.toHaveBeenCalled()
})

const page = (props: Partial<IPopconfirmProps> = {}, onRow = vi.fn()) =>
  render(
    <StrictMode>
      <div onClick={onRow}>
        <IPopconfirm title="Delete the tag?" description="Posts stay." {...props}>
          <span>
            <button type="button">Delete</button>
          </span>
        </IPopconfirm>
        <p>Elsewhere</p>
      </div>
    </StrictMode>,
  )
const trigger = () => screen.getByRole('button', { name: 'Delete' })
const open = () => fireEvent.click(trigger())
const panel = () => screen.queryByRole('dialog')
const ok = () => screen.getByRole('button', { name: 'OK' })
const cancel = () => screen.getByRole('button', { name: 'Cancel' })
const press = (key: string, shiftKey = false) => fireEvent.keyDown(document.activeElement!, { key, shiftKey })

describe('IPopconfirm', () => {
  it('opens named by the question with the focus on OK, keeps Tab inside and gives the focus back on Escape', () => {
    const onOpenChange = vi.fn()
    page({ onOpenChange })
    open()
    expect(screen.getByRole('dialog', { name: 'Delete the tag?', description: 'Posts stay.' })).toBeTruthy()
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(ok())
    press('Tab')
    expect(document.activeElement).toBe(cancel())
    press('Tab', true)
    expect(document.activeElement).toBe(ok())
    press('Escape')
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(trigger())
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it('answers with OK or Cancel, and a press outside answers nothing', () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    const onRow = vi.fn()
    page({ onConfirm, onCancel }, onRow)
    open()
    onRow.mockClear()
    fireEvent.click(ok())
    expect([onConfirm.mock.calls.length, onCancel.mock.calls.length, panel()]).toEqual([1, 0, null])
    expect(onRow).not.toHaveBeenCalled()
    open()
    fireEvent.click(cancel())
    expect([onConfirm.mock.calls.length, onCancel.mock.calls.length, panel()]).toEqual([1, 1, null])
    open()
    fireEvent.pointerDown(screen.getByText('Elsewhere'))
    expect(panel()).toBeNull()
    expect([onConfirm.mock.calls.length, onCancel.mock.calls.length]).toEqual([1, 1])
  })

  it('stays open and busy while the promise of onConfirm runs, then closes', async () => {
    let done = () => {}
    const onConfirm = vi.fn(() => new Promise<void>((resolve) => (done = resolve)))
    page({ onConfirm })
    open()
    fireEvent.click(ok())
    fireEvent.click(ok())
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(ok().getAttribute('aria-busy')).toBe('true')
    expect((cancel() as HTMLButtonElement).disabled).toBe(true)
    await act(async () => done())
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(trigger())
    open()
    expect(ok().getAttribute('aria-busy')).toBeNull()
  })

  it('stays open after a rejection, with OK no longer busy and focused, and the next OK closes it', async () => {
    let settle!: { resolve: () => void; reject: (reason: Error) => void }
    const onConfirm = vi.fn(() => new Promise<void>((resolve, reject) => (settle = { resolve, reject })))
    page({ onConfirm })
    open()
    fireEvent.click(ok())
    panel()!.focus()
    await act(async () => settle.reject(new Error('no')))
    expect(panel()).not.toBeNull()
    expect(ok().getAttribute('aria-busy')).toBeNull()
    expect((cancel() as HTMLButtonElement).disabled).toBe(false)
    expect(document.activeElement).toBe(ok())
    fireEvent.click(ok())
    expect(onConfirm).toHaveBeenCalledTimes(2)
    await act(async () => settle.resolve())
    expect(panel()).toBeNull()
  })

  it('stays open when onConfirm throws instead of returning a promise', async () => {
    const onConfirm = vi.fn(() => {
      throw new Error('no')
    })
    page({ onConfirm })
    open()
    await act(async () => void fireEvent.click(ok()))
    expect(panel()).not.toBeNull()
    expect(ok().getAttribute('aria-busy')).toBeNull()
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('starts a destructive question on Cancel, and goes back to Cancel after a rejection', async () => {
    let reject!: (reason: Error) => void
    page({ danger: true, onConfirm: () => new Promise<void>((_, no) => (reject = no)) })
    open()
    expect(document.activeElement).toBe(cancel())
    fireEvent.click(ok())
    panel()!.focus()
    await act(async () => reject(new Error('no')))
    expect(panel()).not.toBeNull()
    expect(document.activeElement).toBe(cancel())
  })

  it.each(['resolve', 'reject'] as const)('an answer that comes after the panel was closed and opened again leaves the new panel alone (%s)', async (how) => {
    let settle!: { resolve: () => void; reject: (reason: Error) => void }
    const onConfirm = vi.fn(() => new Promise<void>((resolve, reject) => (settle = { resolve, reject })))
    page({ onConfirm })
    open()
    fireEvent.click(ok())
    press('Escape')
    expect(panel()).toBeNull()
    open()
    panel()!.focus()
    await act(async () => settle[how](new Error('no')))
    expect(panel()).not.toBeNull()
    expect(document.activeElement).toBe(panel())
    expect(ok().getAttribute('aria-busy')).toBeNull()
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('gives the panel the focus when OK is disabled, and opens nothing when disabled', () => {
    const view = page({ okDisabled: true })
    open()
    expect(document.activeElement).toBe(panel())
    press('Tab')
    expect(document.activeElement).toBe(cancel())
    view.unmount()
    page({ disabled: true })
    open()
    expect(panel()).toBeNull()
  })
})
