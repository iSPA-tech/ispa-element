import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IAppDownload, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const IOS = 'https://apps.apple.com/app/id1'
const ANDROID = 'https://play.google.com/store/apps/details?id=vn.app'
const mountIt = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  mount(IAppDownload, { props: { ios: IOS, android: ANDROID, ...props }, slots, attachTo: document.body, global: { plugins: [IspaElement] } })

describe('IAppDownload', () => {
  it('draws both links as text buttons with the default strings', () => {
    const w = mountIt()
    const links = w.findAll('a')
    expect(links.map((a) => a.attributes('href'))).toEqual([IOS, ANDROID])
    expect(links[0]!.text()).toBe('Download on the App Store')
    expect(links[1]!.text()).toBe('Get it on Google Play')
    expect(w.find('img').exists()).toBe(false)
    // Same size classes for both: nothing moves when a look swaps.
    const size = (c: string[]) => c.filter((x) => x.startsWith('min-h-') || x.startsWith('px-'))
    expect(size(links[0]!.classes())).toEqual(size(links[1]!.classes()))
  })

  it('has no platform before script and takes the neutral look', () => {
    const w = mountIt()
    expect(w.get('a').classes()).toContain('bg-surface')
  })

  it('the primary look follows the platform', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/124.0 Mobile Safari/537.36')
    const w = mountIt()
    await w.vm.$nextTick()
    expect(w.attributes('data-platform')).toBe('android')
    expect(w.get('[data-store="android"]').classes()).toContain('group-data-[platform=android]/app:bg-primary')
    expect(w.get('[data-store="ios"]').classes()).not.toContain('group-data-[platform=android]/app:bg-primary')
  })

  it('an empty address renders no link', () => {
    const w = mountIt({ android: '' })
    expect(w.findAll('a')).toHaveLength(1)
    expect(w.find('[data-store="android"]').exists()).toBe(false)
  })

  it('a slot replaces the text inside the same link', () => {
    const w = mountIt({ appName: 'Sổ Tay' }, { ios: '<img alt="" src="/badge.svg">' })
    const link = w.get('[data-store="ios"]')
    expect(link.attributes('href')).toBe(IOS)
    expect(link.find('img').exists()).toBe(true)
    expect(link.text()).toBe('')
    // The badge names the link by its own text or alt.
    expect(link.attributes('aria-label')).toBeUndefined()
  })

  it('names the group and the links after the app', () => {
    const w = mountIt({ appName: 'Sổ Tay Công Giáo' })
    expect(w.get('[role="group"]').attributes('aria-label')).toBe('Download Sổ Tay Công Giáo')
    expect(w.get('[data-store="android"]').attributes('aria-label')).toBe('Get it on Google Play, Sổ Tay Công Giáo')
    expect(mountIt().get('[role="group"]').attributes('aria-label')).toBe('Download the app')
  })

  it('the QR block is CSS-only: hidden below md, with a caption', () => {
    expect(mountIt().find('[data-part="qr"]').exists()).toBe(false)
    const w = mountIt({ qr: 'https://example.com/app' })
    const block = w.get('[data-part="qr"]')
    expect(block.classes()).toEqual(expect.arrayContaining(['hidden', 'md:flex']))
    expect(block.find('svg').exists()).toBe(true)
    expect(block.get('[data-part="caption"]').text()).toBe('Scan with your phone to download')
  })

  it('sizes keep every link at 44px or more', () => {
    for (const [size, h] of [['sm', 'min-h-11'], ['base', 'min-h-12'], ['lg', 'min-h-14']]) expect(mountIt({ size }).get('a').classes()).toContain(h)
  })

  it('matches its contract', () => {
    expectContract(IAppDownload, 'app-download')
  })

  it('marks each store with a glyph and leads with the QR code on a wide screen', () => {
    const w = mountIt({ qr: 'https://example.com/app' })
    expect(w.findAll('a [data-part="glyph"]')).toHaveLength(2)
    expect(w.get('[data-part="qr"]').classes()).toContain('md:order-first')
  })
})
