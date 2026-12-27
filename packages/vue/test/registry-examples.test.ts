// The examples the component registry hands to a reader (test/examples/<component>.vue) are mounted here, as written.
// jsdom has no open dialogs; the same stand-in as the plain HTML tests use.
import '../../html/test/setup.ts'
import { mount } from '@vue/test-utils'
import { nextTick, type Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

const examples = import.meta.glob<{ default: Component }>('./examples/*.vue', { eager: true })

const shows: Record<string, () => void> = {
  button: () => expect(document.querySelector('button')!.textContent).toContain('Save'),
  input: () => expect((document.querySelector('label[for="name"]') && document.querySelector<HTMLInputElement>('input#name'))!.value).toBe('Ada'),
  select: () => expect(document.querySelector('[role="combobox"]')!.getAttribute('aria-label')).toBe('City'),
  table: () => expect([...document.querySelectorAll('tbody td')].map((cell) => cell.textContent!.trim())).toEqual(['Ada', 'Grace']),
  form: () => expect(document.querySelector('form button[type="submit"]')!.textContent).toContain('Save'),
  'form-item': () => expect(document.querySelector('label')!.textContent).toContain('Name'),
  modal: () => expect(document.querySelector('dialog')!.textContent).toContain('Rename the tag'),
  pagination: () => expect(document.querySelector('[aria-current="page"]')!.textContent!.trim()).toBe('2'),
  tag: () => expect(document.body.textContent).toContain('Published'),
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('the examples of the registry', () => {
  it('are one for every component the registry has', () => {
    expect(Object.keys(examples).map((file) => file.slice('./examples/'.length, -'.vue'.length)).sort()).toEqual(Object.keys(shows).sort())
  })

  it.each(Object.entries(shows))('%s runs without a warning', async (name, check) => {
    const said = [vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')]
    const wrapper = mount(examples[`./examples/${name}.vue`]!.default, { attachTo: document.body })
    await nextTick()
    check()
    expect(said.flatMap((spy) => spy.mock.calls)).toEqual([])
    wrapper.unmount()
  })
})
