import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IEditableText, type IEditableTextProps } from '../src'

let errors: ReturnType<typeof vi.spyOn>
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const page = (props: Partial<IEditableTextProps>) => (
  <StrictMode>
    <IEditableText label="Name" value="Spring" {...props} />
    <button type="button">elsewhere</button>
  </StrictMode>
)
const mount = (props: Partial<IEditableTextProps> = {}) => {
  errors = vi.spyOn(console, 'error')
  return render(page(props))
}
const pencil = () => screen.getByRole('button', { name: 'Edit Name' })
const input = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Name' })
const elsewhere = () => screen.getByRole('button', { name: 'elsewhere' })
const edit = (text: string) => {
  fireEvent.click(pencil())
  fireEvent.change(input(), { target: { value: text } })
}
const enter = () => fireEvent.keyDown(input(), { key: 'Enter' })
const text = () => document.querySelector('[data-part="text"]')!.textContent

describe('IEditableText', () => {
  it('selects the text on start and saves with Enter, but not while a character is composed', () => {
    const save = vi.fn()
    mount({ onSave: save })
    fireEvent.click(pencil())
    expect(document.activeElement).toBe(input())
    expect([input().selectionStart, input().selectionEnd]).toEqual([0, 6])
    fireEvent.change(input(), { target: { value: ' Summer ' } })
    fireEvent.keyDown(input(), { key: 'Enter', isComposing: true })
    expect(save).not.toHaveBeenCalled()
    enter()
    expect(save.mock.calls).toEqual([['Summer']])
    expect(text()).toBe('Summer')
    expect(document.activeElement).toBe(pencil())
    expect(errors).not.toHaveBeenCalled()
  })

  it('cancels with Escape and keeps the key from what is around it only while editing', () => {
    const outside = vi.fn()
    const cancel = vi.fn()
    errors = vi.spyOn(console, 'error')
    render(
      <div onKeyDown={outside}>
        <IEditableText label="Name" value="Spring" onCancel={cancel} />
      </div>,
    )
    edit('Autumn')
    expect(fireEvent.keyDown(input(), { key: 'Escape' })).toBe(false)
    expect(cancel).toHaveBeenCalledOnce()
    expect(outside).not.toHaveBeenCalled()
    expect(text()).toBe('Spring')
    expect(document.activeElement).toBe(pencil())
    fireEvent.keyDown(pencil(), { key: 'Escape' })
    expect(outside).toHaveBeenCalledOnce()
  })

  it('stays busy while the save runs and opens again with the message it gives back', async () => {
    let answer!: (error?: string) => void
    const save = vi.fn(() => new Promise<string | undefined>((resolve) => (answer = resolve)))
    mount({ onSave: save })
    edit('Taken')
    enter()
    expect(input().readOnly).toBe(true)
    expect(screen.getByRole('status').textContent).toBe('Saving…')
    enter()
    expect(save).toHaveBeenCalledOnce()
    await act(async () => answer('That name is already taken'))
    expect(screen.getByRole('alert').textContent).toBe('That name is already taken')
    expect(input().value).toBe('Taken')
    expect(input().getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(input())
    enter()
    act(() => elsewhere().focus())
    await act(async () => answer())
    expect(text()).toBe('Taken')
    expect(document.activeElement).toBe(elsewhere())
    expect(errors).not.toHaveBeenCalled()
  })

  it('opens again when the save fails', async () => {
    mount({ onSave: () => Promise.reject(new Error('offline')) })
    edit('Summer')
    await act(async () => void enter())
    expect(screen.getByRole('alert').textContent).toBe('Could not save')
  })

  it('saves on leaving the field and leaves the focus where it went', () => {
    const save = vi.fn()
    mount({ onSave: save })
    // jsdom says the page has no focus while the focus moves; a browser says it has.
    const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(false)
    edit('Summer')
    // The window lost the focus, not the field.
    fireEvent.blur(input())
    expect(save).not.toHaveBeenCalled()
    hasFocus.mockReturnValue(true)
    act(() => screen.getByRole('button', { name: 'Save' }).focus())
    expect(save).not.toHaveBeenCalled()
    act(() => input().focus())
    act(() => elsewhere().focus())
    expect(save.mock.calls).toEqual([['Summer']])
    expect(document.activeElement).toBe(elsewhere())
  })

  it('refuses an empty text unless it is not required, and does not save an unchanged one', () => {
    const save = vi.fn()
    const view = mount({ onSave: save })
    edit('  ')
    enter()
    expect(screen.getByRole('alert').textContent).toBe('This field cannot be empty')
    fireEvent.change(input(), { target: { value: 'Spring ' } })
    enter()
    expect(save).not.toHaveBeenCalled()
    view.rerender(page({ onSave: save, required: false, placeholder: 'None' }))
    edit('')
    enter()
    expect(save.mock.calls).toEqual([['']])
    expect(text()).toBe('None')
  })

  it('shows the message of the page, has no pencil when read only and takes a tag it does not have', () => {
    mount({ readOnly: true, error: 'Not allowed', as: 'script' })
    expect(screen.queryByRole('button', { name: 'Edit Name' })).toBeNull()
    expect(screen.getByRole('alert').textContent).toBe('Not allowed')
    expect(document.querySelector('[data-part="text"]')!.tagName).toBe('SPAN')
  })
})
