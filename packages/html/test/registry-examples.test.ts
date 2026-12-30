// @vitest-environment jsdom
// The markup the component registry hands to a reader (test/examples/<component>.html), with the script of the package where the
// registry says to import it.
import './setup.ts'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'

// Without a layout there is no place to find, and the search for one is slow here: each style that it reads of the open panel makes jsdom
// work out hundreds of others.
vi.mock('@ispa-tech/element-core', async (original) => ({ ...(await original<typeof import('@ispa-tech/element-core')>()), anchorTo: () => () => {} }))

const dir = path.join(import.meta.dirname, 'examples')
const load = (name: string) => (document.body.innerHTML = readFileSync(path.join(dir, `${name}.html`), 'utf8'))
const registered = (tag: string) => expect(document.querySelector(tag)!.constructor).toBe(customElements.get(tag))

const shows: Record<string, () => void> = {
  button: () => expect(document.querySelector('button.ispa-button')!.textContent).toContain('Save'),
  input: () => expect(document.querySelector<HTMLInputElement>('input#name')!.value).toBe('Ada'),
  select: () => {
    registered('ispa-select')
    expect(document.querySelector('select')!.value).toBe('hue')
  },
  table: () => {
    registered('ispa-table')
    expect([...document.querySelectorAll('tbody td')].map((cell) => cell.textContent)).toEqual(['Ada', 'Grace'])
  },
  form: () => {
    registered('ispa-form')
    expect(document.querySelector('form')!.checkValidity()).toBe(false)
  },
  'form-item': () => expect(document.querySelector('input')!.getAttribute('aria-describedby')).toBe(document.querySelector('.ispa-form-item__help')!.id),
  modal: () => {
    registered('ispa-dialog')
    const dialog = document.querySelector('dialog')!
    expect(dialog.getAttribute('aria-labelledby')).toBe(dialog.querySelector('h2')!.id)
  },
  pagination: () => expect(document.querySelector('[aria-current="page"]')!.textContent).toBe('2'),
  tag: () => expect(document.querySelector('.ispa-tag')!.textContent).toBe('Published'),
  checkbox: () => expect(document.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).toBe(true),
  switch: () => expect(document.querySelector('[role="switch"]')!.closest('.ispa-switch')!.textContent).toContain('Two-step sign-in'),
  textarea: () => expect(document.querySelector('textarea')!.value).toBe('Call first'),
  'date-picker': () => expect(document.querySelector<HTMLInputElement>('input[aria-label="Due date"]')!.value).toBe('2026-12-14'),
  tabs: () => expect(document.querySelector('[role="tab"][aria-selected="true"]')!.textContent).toBe('Overview'),
  breadcrumb: () => expect(document.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe('Desk lamp'),
  card: () => expect(document.querySelector('a[href="#edit"]')!.textContent).toBe('Edit'),
  drawer: () => {
    registered('ispa-dialog')
    const dialog = document.querySelector('dialog')!
    expect(dialog.getAttribute('aria-labelledby')).toBe(dialog.querySelector('h2')!.id)
  },
  popconfirm: () => {
    registered('ispa-popconfirm')
    document.querySelector('button')!.click()
    expect(document.querySelector('ispa-popconfirm')!.textContent).toContain('Delete this tag?')
  },
  'range-picker': () => {
    registered('ispa-picker')
    expect([...document.querySelectorAll<HTMLInputElement>('input[name="stay"]')].map((one) => one.value)).toEqual(['2026-12-10', '2026-12-14'])
  },
  'radio-group': () => expect(document.querySelector<HTMLInputElement>('input[type="radio"]:checked')!.value).toBe('draft'),
  'checkbox-group': () => expect([...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].map((one) => one.checked)).toEqual([true, false]),
  'chip-group': () => expect([...document.querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]')].map((one) => one.checked)).toEqual([true, false]),
  'input-number': () => expect(document.querySelector<HTMLInputElement>('input[aria-label="Guests"]')!.value).toBe('2'),
  popover: () => expect(document.querySelector<HTMLElement>(`#${document.querySelector('button')!.getAttribute('popovertarget')}`)!.textContent).toContain('Only posts that are published.'),
  empty: () => expect(document.body.textContent).toMatch(/No orders yet[\s\S]*Create an order/),
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('the examples of the registry', () => {
  it.each(Object.entries(shows))('%s runs without a warning', (name, check) => {
    const said = [vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')]
    load(name)
    check()
    expect(said.flatMap((spy) => spy.mock.calls)).toEqual([])
  })
})
