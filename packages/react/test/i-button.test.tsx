import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode, useState, type FormEvent } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IButton } from '../src'

afterEach(cleanup)

describe('the form of a loading submit button', () => {
  const sent = vi.fn()
  beforeEach(() => void sent.mockClear())
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    sent(event.currentTarget.id)
  }
  const send = (id: string) => (document.getElementById(id) as HTMLFormElement).requestSubmit()
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

  /** Publish and Save load by a prop, or because the page starts to save in their click handler. */
  function Page({ publish = false, save = false, gone = false }) {
    const [saving, setSaving] = useState(false)
    return (
      <>
        <form id="post" onSubmit={submit}>
          <input aria-label="Title" />
          <button type="submit">Draft</button>
          {!gone && <IButton type="submit" loading={publish || saving} onClick={() => setSaving(true)}>Publish</IButton>}
        </form>
        <form id="search" onSubmit={submit}>
          <button type="submit">Find</button>
          <IButton type="submit" form="profile" loading={save}>Save</IButton>
        </form>
        <form id="profile" onSubmit={submit} />
      </>
    )
  }

  it('is sent once on a double click', () => {
    render(<StrictMode><Page /></StrictMode>)
    press('Publish')
    press('Publish')
    expect(sent.mock.calls).toEqual([['post']])
  })

  it('is not sent by Enter in a field', () => {
    render(<Page publish />)
    // jsdom does not send a form on Enter: as a browser does, the first submit button of the form is clicked.
    fireEvent.click(document.querySelector('#post button')!)
    expect(sent).not.toHaveBeenCalled()
  })

  it('is not sent by a second submit button', () => {
    render(<Page publish />)
    press('Draft')
    expect(sent).not.toHaveBeenCalled()
  })

  it('is not sent by requestSubmit()', () => {
    render(<Page publish />)
    send('post')
    expect(sent).not.toHaveBeenCalled()
  })

  it('does not hold back another form', () => {
    render(<Page publish />)
    press('Find')
    send('profile')
    expect(sent.mock.calls).toEqual([['search'], ['profile']])
  })

  it('is the one the `form` attribute names, not the one around the button', () => {
    render(<Page save />)
    send('profile')
    expect(sent).not.toHaveBeenCalled()
    press('Find')
    expect(sent.mock.calls).toEqual([['search']])
  })

  it('can be sent again as soon as loading ends', () => {
    const { rerender } = render(<Page publish />)
    send('post')
    rerender(<Page />)
    send('post')
    expect(sent.mock.calls).toEqual([['post']])
  })

  it('can be sent again as soon as the loading button is gone', () => {
    const { rerender } = render(<Page publish />)
    send('post')
    rerender(<Page publish gone />)
    send('post')
    expect(sent.mock.calls).toEqual([['post']])
  })

  it('is sent by the click whose own handler turns loading on, and not again after it', async () => {
    render(<Page />)
    press('Publish')
    expect(screen.getByRole('button', { name: 'Publish' }).getAttribute('aria-busy')).toBe('true')
    expect(sent).toHaveBeenCalledTimes(1)
    await new Promise((resolve) => setTimeout(resolve, 5))
    send('post')
    press('Draft')
    expect(sent).toHaveBeenCalledTimes(1)
  })
})

it('gives the page the element, through an object or a function', () => {
  const [object, fn] = [{ current: null as HTMLButtonElement | null }, vi.fn()]
  render(<><IButton ref={object}>One</IButton><IButton ref={fn} href="/two">Two</IButton></>)
  expect(object.current).toBe(screen.getByRole('button'))
  expect(fn).toHaveBeenCalledWith(screen.getByRole('link'))
})

describe('a circle button', () => {
  const only = (node: Parameters<typeof render>[0]) => render(node).container.firstElementChild!.classList.contains('ispa-button--icon-only')
  it('is a real circle with an icon alone, also while it loads', () => {
    expect(only(<IButton shape="circle" icon={<svg />} aria-label="Settings" />)).toBe(true)
    expect(only(<IButton shape="circle" icon={<svg />} aria-label="Settings" loading />)).toBe(true)
    expect(only(<IButton shape="circle" icon={<svg />} aria-label="Settings" href="#x">{false}{null}{''}</IButton>)).toBe(true)
  })
  it('is a pill with a label or as a block, and other shapes stay as they are', () => {
    expect(only(<IButton shape="circle" icon={<svg />}>Settings</IButton>)).toBe(false)
    expect(only(<IButton shape="circle" icon={<svg />}>{0}</IButton>)).toBe(false)
    expect(only(<IButton shape="circle" icon={<svg />} aria-label="Settings" block />)).toBe(false)
    expect(only(<IButton icon={<svg />} aria-label="Settings" />)).toBe(false)
  })
})
