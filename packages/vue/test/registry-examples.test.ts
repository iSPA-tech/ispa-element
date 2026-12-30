/// <reference types="vite/client" />
// The examples the component registry hands to a reader (test/examples/<component>.vue) are mounted here, as written.
// jsdom has no open dialogs; the same stand-in as the plain HTML tests use.
import '../../html/test/setup.ts'
import { mount } from '@vue/test-utils'
import { IButton } from '../src/index.ts'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { nextTick, type Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

const examples = import.meta.glob<{ default: Component }>('./examples/*.vue', { eager: true })

const shows: Record<string, () => void | Promise<void>> = {
  button: () => expect(document.querySelector('button')!.textContent).toContain('Save'),
  input: () => expect((document.querySelector('label[for="name"]') && document.querySelector<HTMLInputElement>('input#name'))!.value).toBe('Ada'),
  select: () => expect(document.querySelector('[role="combobox"]')!.getAttribute('aria-label')).toBe('City'),
  table: () => expect([...document.querySelectorAll('tbody td')].map((cell) => cell.textContent!.trim())).toEqual(['Ada', 'Grace']),
  form: () => expect(document.querySelector('form button[type="submit"]')!.textContent).toContain('Save'),
  'form-item': () => expect(document.querySelector('label')!.textContent).toContain('Name'),
  modal: () => expect(document.querySelector('dialog')!.textContent).toContain('Rename the tag'),
  pagination: () => expect(document.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe('2'),
  tag: () => expect(document.body.textContent).toContain('Published'),
  checkbox: () => expect(document.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).toBe(true),
  switch: () => expect(document.querySelector('[role="switch"]')!.closest('.i-switch')!.textContent).toContain('Two-step sign-in'),
  textarea: () => expect(document.querySelector('textarea')!.value).toBe('Call first'),
  'date-picker': () => expect(document.querySelector<HTMLInputElement>('input[aria-label="Due date"]')!.value).toBe('14/12/2026'),
  tabs: () => expect(document.querySelector('[role="tab"][aria-selected="true"]')!.textContent).toBe('Details'),
  breadcrumb: () => expect(document.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe('Desk lamp'),
  card: () => expect(document.querySelector('a[href="#edit"]')!.textContent).toBe('Edit'),
  drawer: () => expect(document.querySelector('dialog')!.textContent).toContain('Edit post'),
  popconfirm: () => expect(document.querySelector('button')!.textContent).toContain('Delete'),
  'range-picker': () => expect([...document.querySelectorAll('input')].map((one) => one.value).filter(Boolean)).toEqual(['10/12/2026', '14/12/2026']),
  'radio-group': () => expect(document.querySelector<HTMLInputElement>('input[type="radio"]:checked')!.value).toBe('draft'),
  'checkbox-group': () => expect([...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].map((one) => one.checked)).toEqual([true, false]),
  'chip-group': () => expect([...document.querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]')].map((one) => one.checked)).toEqual([true, false]),
  'input-number': () => expect(document.querySelector<HTMLInputElement>('input[aria-label="Guests"]')!.value).toBe('2'),
  popover: async () => {
    document.querySelector('button')!.click()
    await nextTick()
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain('Only posts that are published.')
  },
  empty: () => expect(document.body.textContent).toMatch(/No orders yet[\s\S]*Create an order/),
  confirm: async () => {
    document.querySelector('button')!.click()
    await vi.waitFor(() => expect(document.querySelector('dialog')!.textContent).toContain('Delete this post?'))
    ;[...document.querySelectorAll<HTMLButtonElement>('dialog button')].find((one) => one.textContent!.trim() === 'Delete')!.click()
    await vi.waitFor(() => expect(document.body.textContent).toContain('Posts: 0'))
  },
  toast: async () => {
    document.querySelector('button')!.click()
    await vi.waitFor(() => expect(document.body.textContent).toContain('Saved'))
  },
  'theme-switch': () => expect(document.querySelectorAll('[role="radio"]')).toHaveLength(3),
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('the examples of the registry', () => {
  it('are each run here', () => {
    expect(Object.keys(examples).map((file) => file.slice('./examples/'.length, -'.vue'.length)).sort()).toEqual(Object.keys(shows).sort())
  })

  it.each(Object.entries(shows))('%s runs without a warning', async (name, check) => {
    const said = [vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')]
    const wrapper = mount(examples[`./examples/${name}.vue`]!.default, { attachTo: document.body })
    // Vue drops an event of the millisecond in which its listener was attached.
    await new Promise((resolve) => setTimeout(resolve, 5))
    await check()
    expect(said.flatMap((spy) => spy.mock.calls)).toEqual([])
    wrapper.unmount()
  })
})

describe('what the registry says about the button', () => {
  const { aliases } = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../contracts/registry/vue/button.json'), 'utf8')) as { aliases: { value: string; same_as: string }[] }

  it('draws each alias as the variant it names', () => {
    expect(aliases.length).toBeGreaterThan(0)
    for (const { value, same_as } of aliases) expect(mount(IButton, { props: { variant: value } }).classes(), value).toEqual(mount(IButton, { props: { variant: same_as } }).classes())
  })
})
