import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeAll, expect, it } from 'vitest'
import { IAlert, IFormItem, IModal, ISelect } from '../src'

afterEach(cleanup)
beforeAll(() => {
  // jsdom has the element and not its methods.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }
})

it('the title of an alert is a heading of the level that the page asks for', () => {
  render(<><IAlert title="A">x</IAlert><IAlert title="B" headingLevel={2}>x</IAlert></>)
  expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('A')
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('B')
})

it('the list of a select has the name of its field', () => {
  const options = [{ value: 'a', label: 'Ann' }]
  render(
    <>
      <IFormItem label="Coach" required><ISelect placeholder="No coach" options={options} /></IFormItem>
      <label htmlFor="own">City</label><ISelect id="own" placeholder="Any" options={options} />
      <ISelect aria-label="Level" placeholder="All" options={options} />
      <ISelect placeholder="Nothing else" options={options} />
    </>,
  )
  const names = screen.getAllByRole('combobox').map((field) => {
    fireEvent.keyDown(field, { key: 'ArrowDown' })
    const list = document.getElementById(field.getAttribute('aria-controls')!)!
    const name = list.getAttribute('aria-label')
    fireEvent.keyDown(field, { key: 'Escape' })
    return name
  })
  expect(names).toEqual(['Coach', 'City', 'Level', 'Nothing else'])
})

it('a modal keeps what was typed in it, or starts anew with destroyOnClose', async () => {
  let show: (open: boolean) => void
  function Page({ anew }: { anew: boolean }) {
    const [open, setOpen] = useState(false)
    show = setOpen
    return <IModal open={open} title="Edit" destroyOnClose={anew}><input aria-label="Name" /></IModal>
  }
  for (const anew of [false, true]) {
    render(<Page anew={anew} />)
    const field = () => document.querySelector<HTMLInputElement>('dialog input')
    await act(async () => show(true))
    fireEvent.input(field()!, { target: { value: 'Ann' } })
    await act(async () => show(false))
    expect(Boolean(field())).toBe(!anew)
    await act(async () => show(true))
    expect(field()!.value).toBe(anew ? '' : 'Ann')
    cleanup()
  }
})
