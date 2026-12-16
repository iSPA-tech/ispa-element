import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { IThemeSwitch, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

type Listener = () => void
let dark = false
let listeners: Listener[] = []

beforeEach(() => {
  dark = false
  listeners = []
  vi.stubGlobal('matchMedia', (q: string) =>
    q.includes('reduce')
      ? { matches: false, media: q }
      : {
          get matches() {
            return dark
          },
          media: q,
          addEventListener: (_: string, fn: Listener) => listeners.push(fn),
          removeEventListener: (_: string, fn: Listener) => (listeners = listeners.filter((l) => l !== fn)),
        },
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.body.innerHTML = ''
})

const mountIt = (props: Record<string, unknown> = {}) => mount(IThemeSwitch, { props, attachTo: document.body, global: { plugins: [IspaElement] } })
const radios = (w: ReturnType<typeof mountIt>) => w.findAll('[role="radio"]')
const checked = (w: ReturnType<typeof mountIt>) => radios(w).map((r) => r.attributes('aria-checked'))

describe('IThemeSwitch', () => {
  it('segmented is a radiogroup named Theme with Light, Dark and System', () => {
    const w = mountIt()
    expect(w.get('[role="radiogroup"]').attributes('aria-label')).toBe('Theme')
    expect(radios(w).map((r) => r.attributes('aria-label'))).toEqual(['Light', 'Dark', 'System'])
    expect(radios(w).map((r) => r.attributes('title'))).toEqual(['Light', 'Dark', 'System'])
    radios(w).forEach((r) => expect(r.find('svg').attributes('aria-hidden')).toBe('true'))
  })

  it('label renames the group', () => {
    expect(mountIt({ label: 'Giao diện' }).get('[role="radiogroup"]').attributes('aria-label')).toBe('Giao diện')
  })

  it('starts on system and is one tab stop on the chosen option', () => {
    const w = mountIt()
    expect(checked(w)).toEqual(['false', 'false', 'true'])
    expect(radios(w).map((r) => r.attributes('tabindex'))).toEqual(['-1', '-1', '0'])
  })

  it('starts on the stored choice', async () => {
    localStorage.setItem('ispa.theme', 'dark')
    const w = mountIt()
    await nextTick()
    expect(checked(w)).toEqual(['false', 'true', 'false'])
  })

  it('choosing dark sets data-theme, stores it and emits change', async () => {
    const w = mountIt()
    await radios(w)[1]!.trigger('click')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('ispa.theme')).toBe('dark')
    expect(checked(w)).toEqual(['false', 'true', 'false'])
    expect(w.emitted('change')).toEqual([['dark']])
  })

  it('choosing the chosen option again emits nothing', async () => {
    const w = mountIt()
    await radios(w)[2]!.trigger('click')
    expect(w.emitted('change')).toBeUndefined()
  })

  it('arrow keys, Home and End choose as they move the focus, and wrap', async () => {
    const w = mountIt()
    await radios(w)[2]!.trigger('keydown', { key: 'ArrowRight' })
    expect(checked(w)).toEqual(['true', 'false', 'false'])
    expect(document.activeElement).toBe(radios(w)[0]!.element)
    await radios(w)[0]!.trigger('keydown', { key: 'End' })
    expect(checked(w)).toEqual(['false', 'false', 'true'])
    await radios(w)[2]!.trigger('keydown', { key: 'Home' })
    expect(document.documentElement.dataset.theme).toBe('light')
    await radios(w)[0]!.trigger('keydown', { key: 'ArrowLeft' })
    expect(checked(w)).toEqual(['false', 'false', 'true'])
  })

  it('system follows the OS while the page is open, and stops when another theme is chosen', async () => {
    const w = mountIt()
    await radios(w)[2]!.trigger('click')
    expect(document.documentElement.dataset.theme).toBeUndefined()
    dark = true
    listeners.forEach((l) => l())
    expect(document.documentElement.dataset.theme).toBe('dark')
    await radios(w)[0]!.trigger('click')
    dark = false
    listeners.forEach((l) => l())
    expect(document.documentElement.dataset.theme).toBe('light')
    dark = true
    listeners.forEach((l) => l())
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('two switches on a page stay in step', async () => {
    const a = mountIt()
    const b = mountIt({ variant: 'toggle' })
    await radios(a)[1]!.trigger('click')
    expect(b.get('button').attributes('aria-pressed')).toBe('true')
    expect(b.emitted('change')).toBeUndefined()
    await b.get('button').trigger('click')
    expect(checked(a)).toEqual(['true', 'false', 'false'])
  })

  it('stops listening to the OS when removed', () => {
    const w = mountIt()
    expect(listeners).toHaveLength(1)
    w.unmount()
    expect(listeners).toHaveLength(0)
  })

  it('toggle is one button, pressed while dark, and a press flips the theme', async () => {
    const w = mountIt({ variant: 'toggle' })
    expect(w.find('[role="radiogroup"]').exists()).toBe(false)
    const button = w.get('button')
    expect(button.attributes('aria-pressed')).toBe('false')
    expect(button.attributes('aria-label')).toBe('Theme: Dark')
    await button.trigger('click')
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('ispa.theme')).toBe('dark')
    expect(w.emitted('change')).toEqual([['dark']])
    await button.trigger('click')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(w.emitted('change')![1]).toEqual(['light'])
  })

  it('toggle on a dark OS starts pressed and the first press goes to light', async () => {
    dark = true
    const w = mountIt({ variant: 'toggle' })
    await nextTick()
    expect(w.get('button').attributes('aria-pressed')).toBe('true')
    await w.get('button').trigger('click')
    expect(localStorage.getItem('ispa.theme')).toBe('light')
  })

  it('matches its contract', () => {
    expectContract(IThemeSwitch, 'theme-switch')
  })
})
