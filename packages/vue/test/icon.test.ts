import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IIcon, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const HOME = 'M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z'
const FALLBACK = 'M2 12C2 16.97 6.03 21 11 21'

function mountIcon(props: Record<string, unknown>, icons: Record<string, string> = { home: HOME }) {
  return mount(IIcon, { props, global: { plugins: [[IspaElement, { icons }]] } })
}

afterEach(() => vi.restoreAllMocks())

describe('IIcon', () => {
  it('icon resolves from registry', () => {
    const w = mountIcon({ icon: 'home' })
    const svg = w.find('svg')
    expect(svg.classes()).toContain('cms-icon')
    expect(svg.attributes('viewBox')).toBe('0 0 24 24')
    expect(svg.attributes('width')).toBe('24')
    expect(w.find('path').attributes('d')).toBe(HOME)
  })

  it('icon path prop wins', () => {
    const w = mountIcon({ icon: 'home', path: 'M0 0h24v24H0z' })
    expect(w.find('path').attributes('d')).toBe('M0 0h24v24H0z')
  })

  it('icon size sets width and height', () => {
    const w = mountIcon({ icon: 'home', size: 16 })
    expect(w.find('svg').attributes('width')).toBe('16')
    expect(w.find('svg').attributes('height')).toBe('16')
  })

  it('icon takes the current text colour', () => {
    expect(mountIcon({ icon: 'home' }).find('path').attributes('fill')).toBe('currentColor')
  })

  it('unknown icon renders nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const w = mountIcon({ icon: 'no-such-icon' })
    expect(w.find('svg').exists()).toBe(false)
    mountIcon({ icon: 'no-such-icon' })
    expect(warn.mock.calls.filter((c) => String(c[0]).includes('no-such-icon'))).toHaveLength(1)
  })

  it('unknown icon falls back to a registered reload-alert', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const w = mountIcon({ icon: 'another-missing-icon' }, { 'reload-alert': FALLBACK })
    expect(w.find('path').attributes('d')).toBe(FALLBACK)
  })

  it('empty icon renders nothing and does not warn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const w = mountIcon({ icon: '' })
    expect(w.find('svg').exists()).toBe(false)
    expect(warn).not.toHaveBeenCalled()
  })

  it('icon matches its contract', () => {
    expectContract(IIcon, 'icon')
  })
})

describe('IIcon for assistive technology', () => {
  it('is hidden by default and an image when it has a label', () => {
    expect(mountIcon({ icon: 'home' }).get('svg').attributes('aria-hidden')).toBe('true')
    const named = mountIcon({ icon: 'home', label: 'Home' }).get('svg')
    expect(named.attributes('aria-hidden')).toBeUndefined()
    expect(named.attributes('role')).toBe('img')
    expect(named.attributes('aria-label')).toBe('Home')
  })

  it('draws nothing for an unknown name in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    expect(mountIcon({ icon: 'nope' }, { 'reload-alert': FALLBACK }).find('svg').exists()).toBe(false)
    vi.unstubAllEnvs()
  })
})
