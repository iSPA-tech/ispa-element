// @vitest-environment jsdom
// The examples the component registry hands to a reader (test/examples/<component>.svelte) are mounted here, as written.
import '../../html/test/setup.ts'
import IButton from '../src/components/i-button.svelte'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { flushSync, mount, unmount, type Component } from 'svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'

const examples = import.meta.glob<{ default: Component }>('./examples/*.svelte')

const shows: Record<string, () => void> = {
  button: () => expect(document.querySelector('button')!.textContent).toContain('Save'),
  input: () => expect((document.querySelector('label[for="name"]') && document.querySelector<HTMLInputElement>('input#name'))!.value).toBe('Ada'),
  select: () => expect(document.querySelector('select, [role="combobox"]')!.getAttribute('aria-label')).toBe('City'),
  table: () => expect([...document.querySelectorAll('tbody td')].map((cell) => cell.textContent!.trim())).toEqual(['Ada', 'Grace']),
  form: () => expect(document.querySelector('form button[type="submit"]')!.textContent).toContain('Save'),
  'form-item': () => expect(document.querySelector('label')!.textContent).toContain('Name'),
  modal: () => expect(document.querySelector('dialog')!.textContent).toContain('Rename the tag'),
  pagination: () => expect(document.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe('2'),
  tag: () => expect(document.body.textContent).toContain('Published'),
  checkbox: () => expect(document.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).toBe(true),
  switch: () => expect(document.querySelector('[role="switch"]')!.closest('.ispa-switch')!.textContent).toContain('Two-step sign-in'),
  textarea: () => expect(document.querySelector('textarea')!.value).toBe('Call first'),
  'date-picker': () => expect(document.querySelector<HTMLInputElement>('input[aria-label="Due date"]')!.value).toBe('2026-12-14'),
  tabs: () => expect(document.querySelector('[role="tab"][aria-selected="true"]')!.textContent).toBe('Details'),
  breadcrumb: () => expect(document.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe('Desk lamp'),
  card: () => expect(document.querySelector('a[href="#edit"]')!.textContent).toBe('Edit'),
  drawer: () => expect(document.querySelector('dialog')!.textContent).toContain('Edit post'),
  popconfirm: () => expect(document.querySelector('ispa-popconfirm[question="Delete this tag?"] button')!.textContent).toContain('Delete'),
  'range-picker': () => expect([...document.querySelectorAll<HTMLInputElement>('input[name="stay"]')].map((one) => one.value)).toEqual(['2026-12-10', '2026-12-14']),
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
  it('are each run here', () => {
    expect(Object.keys(examples).map((file) => file.slice('./examples/'.length, -'.svelte'.length)).sort()).toEqual(Object.keys(shows).sort())
  })

  it.each(Object.entries(shows))('%s runs without a warning', async (name, check) => {
    const said = [vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')]
    const app = mount((await examples[`./examples/${name}.svelte`]!()).default, { target: document.body })
    flushSync()
    check()
    expect(said.flatMap((spy) => spy.mock.calls)).toEqual([])
    await unmount(app)
  })
})

describe('what the registry says about the button', () => {
  const { unsupported_values } = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../contracts/registry/svelte/button.json'), 'utf8')) as { unsupported_values: { variant: string[] } }
  const drawn = (variant: string) => {
    const app = mount(IButton, { target: document.body, props: { variant } })
    const found = document.body.querySelector('button')!.className
    void unmount(app)
    document.body.innerHTML = ''
    return found
  }

  it('draws a value it lists as unsupported as the default button', () => {
    expect(unsupported_values.variant.length).toBeGreaterThan(0)
    for (const value of unsupported_values.variant) expect(drawn(value), value).toBe(drawn('default'))
  })
})
