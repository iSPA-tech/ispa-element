/// <reference types="vite/client" />
// The examples the component registry hands to a reader (test/examples/<component>.tsx) are rendered here, as written.
// jsdom has no open dialogs; the same stand-in as the plain HTML tests use.
import '../../html/test/setup.ts'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { IButton } from '../src'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { ComponentType } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const examples = import.meta.glob<{ default: ComponentType }>('./examples/*.tsx', { eager: true })

// React has no form component, so there is no `form` here.
const shows: Record<string, () => void> = {
  button: () => expect(document.querySelector('button')!.textContent).toContain('Save'),
  input: () => expect((document.querySelector('label[for="name"]') && document.querySelector<HTMLInputElement>('input#name'))!.value).toBe('Ada'),
  select: () => expect(document.body.innerHTML).toContain('aria-label="City"'),
  table: () => expect([...document.querySelectorAll('tbody td')].map((cell) => cell.textContent!.trim())).toEqual(['Ada', 'Grace']),
  'form-item': () => expect(document.querySelector('label')!.textContent).toContain('Name'),
  modal: () => expect(document.querySelector('dialog')!.textContent).toContain('Rename the tag'),
  pagination: () => expect(document.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe('2'),
  tag: () => expect(document.body.textContent).toContain('Published'),
  checkbox: () => expect(document.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).toBe(true),
  switch: () => expect(document.querySelector('[role="switch"]')!.closest('.ispa-switch')!.textContent).toContain('Two-step sign-in'),
  textarea: () => expect(document.querySelector('textarea')!.value).toBe('Call first'),
  'date-picker': () => expect(document.querySelector<HTMLInputElement>('input[aria-label="Due date"]')!.value).toBe('14/12/2026'),
  tabs: () => expect(document.querySelector('[role="tab"][aria-selected="true"]')!.textContent).toBe('Details'),
  breadcrumb: () => expect(document.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe('Desk lamp'),
  card: () => expect(document.querySelector('a[href="#edit"]')!.textContent).toBe('Edit'),
  drawer: () => expect(document.querySelector('dialog')!.textContent).toContain('Edit post'),
  popconfirm: () => {
    fireEvent.click(document.querySelector('button')!)
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain('Delete this tag?')
  },
  confirm: () => {
    fireEvent.click(screen.getByRole('button', { name: 'Remove Spring offers' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(document.body.textContent).toContain('Posts: 0')
  },
  'theme-switch': () => expect(document.querySelector('[role="radiogroup"][aria-label="Theme"] [aria-checked="true"]')!.getAttribute('aria-label')).toBe('System'),
  toast: () => {
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(document.querySelector('[data-part="toast"]')!.textContent).toBe('Saved')
  },
  'range-picker': () => expect([...document.querySelectorAll('input')].map((one) => one.value).filter(Boolean)).toEqual(['10/12/2026', '14/12/2026']),
  'radio-group': () => expect(document.querySelector<HTMLInputElement>('input[type="radio"]:checked')!.value).toBe('draft'),
  'checkbox-group': () => expect([...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].map((one) => one.checked)).toEqual([true, false]),
  'chip-group': () => expect([...document.querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]')].map((one) => one.checked)).toEqual([true, false]),
  'input-number': () => expect(document.querySelector<HTMLInputElement>('input[aria-label="Guests"]')!.value).toBe('2'),
  popover: () => {
    fireEvent.click(document.querySelector('button')!)
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain('Only posts that are published.')
  },
  empty: () => expect(document.body.textContent).toMatch(/No orders yet[\s\S]*Create an order/),
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('the examples of the registry', () => {
  it('are each run here', () => {
    expect(Object.keys(examples).map((file) => file.slice('./examples/'.length, -'.tsx'.length)).sort()).toEqual(Object.keys(shows).sort())
  })

  it.each(Object.entries(shows))('%s runs without a warning', (name, check) => {
    const said = [vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')]
    const Example = examples[`./examples/${name}.tsx`]!.default
    render(<Example />)
    check()
    expect(said.flatMap((spy) => spy.mock.calls)).toEqual([])
  })
})

describe('what the registry says about the button', () => {
  const { aliases } = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../contracts/registry/react/button.json'), 'utf8')) as { aliases: { value: string; same_as: string }[] }
  const drawn = (variant: string) => render(<IButton variant={variant} />).container.firstElementChild!.className

  it('draws each alias as the variant it names', () => {
    expect(aliases.length).toBeGreaterThan(0)
    for (const { value, same_as } of aliases) expect(drawn(value), value).toBe(drawn(same_as))
  })
})
