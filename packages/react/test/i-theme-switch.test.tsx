import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import * as core from '@ispa-tech/element-core'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, IspaProvider, IThemeSwitch, readTheme } from '../src'

const errors = vi.spyOn(console, 'error')
let dark = false
const system = new Set<() => void>()
beforeEach(() => {
  errors.mockClear()
  dark = false
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() { return query.includes('dark') && dark },
    addEventListener: (_: string, fn: () => void) => system.add(fn),
    removeEventListener: (_: string, fn: () => void) => system.delete(fn),
  }))
})
afterEach(() => {
  cleanup()
  expect(system.size).toBe(0)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
  delete document.documentElement.dataset.theme
  expect(errors.mock.calls).toEqual([])
})
const theme = () => document.documentElement.dataset.theme
const chosen = () => screen.getAllByRole('radio').filter((one) => one.getAttribute('aria-checked') === 'true').map((one) => one.getAttribute('aria-label'))
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key })

describe('IThemeSwitch', () => {
  it('shows the stored choice without applying it, and is one tab stop', () => {
    localStorage.setItem('ispa.theme', 'dark')
    const onChange = vi.fn()
    render(<StrictMode><IThemeSwitch onChange={onChange} /></StrictMode>)
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeTruthy()
    expect([chosen(), theme(), onChange.mock.calls.length]).toEqual([['Dark'], undefined, 0])
    expect(screen.getAllByRole('radio').map((one) => one.tabIndex)).toEqual([-1, 0, -1])
    // A press on it applies what the page never applied; it is no other choice.
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect([theme(), onChange.mock.calls.length]).toEqual(['dark', 0])
  })

  it('applies, remembers and reports a choice, with the pointer and the arrow keys', () => {
    const onChange = vi.fn()
    render(<IThemeSwitch onChange={onChange} />)
    expect(chosen()).toEqual(['System'])
    fireEvent.click(screen.getByRole('radio', { name: 'Light' }))
    expect([theme(), localStorage.getItem('ispa.theme'), chosen()]).toEqual(['light', 'light', ['Light']])
    act(() => screen.getByRole('radio', { name: 'Light' }).focus())
    press('ArrowRight')
    expect([theme(), chosen(), document.activeElement!.getAttribute('aria-label')]).toEqual(['dark', ['Dark'], 'Dark'])
    press('End')
    press('ArrowDown')
    press('Home')
    press('a')
    expect(onChange.mock.calls.flat()).toEqual(['light', 'dark', 'system', 'light'])
  })

  it('follows the device only on System', () => {
    render(<IThemeSwitch />)
    const change = (now: boolean) => act(() => ((dark = now), system.forEach((fn) => fn())))
    change(true)
    expect(theme()).toBe('dark')
    fireEvent.click(screen.getByRole('radio', { name: 'Light' }))
    change(false)
    change(true)
    expect(theme()).toBe('light')
  })

  it('stays in step with another switch and with the page, without reporting that', () => {
    const onChange = vi.fn()
    render(<><IThemeSwitch /><IThemeSwitch variant="toggle" onChange={onChange} className="own" /></>)
    const toggle = screen.getByRole('button', { name: 'Theme: Dark' })
    expect([toggle.getAttribute('aria-pressed'), toggle.className.includes('own')]).toEqual(['false', true])
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    act(() => applyTheme('light'))
    expect([toggle.getAttribute('aria-pressed'), chosen()]).toEqual(['false', ['Light']])
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(toggle)
    expect([onChange.mock.calls.flat(), chosen(), theme()]).toEqual([['dark'], ['Dark'], 'dark'])
  })

  it('works where the storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    render(<IThemeSwitch />)
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect([theme(), chosen()]).toEqual(['dark', ['Dark']])
  })

  it('has texts of the page', () => {
    render(<IspaProvider t={(key, fallback) => (key === 'ispa.theme-switch.dark' ? 'Tối' : fallback)}><IThemeSwitch label="Giao diện" /></IspaProvider>)
    expect(screen.getByRole('radiogroup', { name: 'Giao diện' })).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'Tối' }).title).toBe('Tối')
  })
})

it('gives the two functions of the core that apply the theme at start-up', () => {
  expect([applyTheme, readTheme]).toEqual([core.applyTheme, core.readTheme])
})
