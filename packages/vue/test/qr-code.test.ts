import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { qrMatrix } from '@ispa-tech/element-core'
import { IQrCode, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountIt = (props: Record<string, unknown> = {}) =>
  mount(IQrCode, { props: { value: 'https://example.com/ve/123', ...props }, global: { plugins: [IspaElement] } })

describe('IQrCode', () => {
  it('draws one path in a named image, with crisp edges and the quiet zone in the viewBox', () => {
    const w = mountIt()
    const svg = w.get('svg')
    expect(svg.attributes('role')).toBe('img')
    expect(svg.attributes('aria-label')).toBe('QR code')
    expect(svg.attributes('shape-rendering')).toBe('crispEdges')
    expect(w.findAll('path')).toHaveLength(1)
    const side = qrMatrix('https://example.com/ve/123')!.length + 8
    expect(svg.attributes('viewBox')).toBe(`0 0 ${side} ${side}`)
    expect(w.attributes('data-state')).toBe('ready')
  })

  it('takes its size, name and colour from the props', () => {
    const w = mountIt({ size: 220, label: 'Link to the ticket', color: 'primary' })
    expect(w.get('[data-part="frame"]').attributes('style')).toContain('width: 220px')
    expect(w.get('svg').attributes('aria-label')).toBe('Link to the ticket')
    expect(w.get('svg').classes()).toContain('text-brand-700')
    expect(mountIt().get('svg').classes()).toContain('text-base-900')
  })

  it('encodes Vietnamese text without throwing', () => {
    expect(mountIt({ value: 'Xin chào Việt Nam' }).findAll('path')).toHaveLength(1)
  })

  it('shows the error state, not an exception, for text that is too long', () => {
    const w = mountIt({ value: 'a'.repeat(4000) })
    expect(w.attributes('data-state')).toBe('error')
    expect(w.find('svg').exists()).toBe(false)
    expect(w.get('[data-part="error"]').text()).toBe('This text is too long for a QR code')
    expect(w.find('button').exists()).toBe(false)
  })

  it('forces the highest error correction with an icon, and draws it small and decorative in the centre', () => {
    const plain = mountIt({ value: 'https://example.com/a-fairly-long-address/with/some/path' })
    const withIcon = mountIt({ value: 'https://example.com/a-fairly-long-address/with/some/path', icon: '/logo.png' })
    const img = withIcon.get('img')
    expect(img.attributes('src')).toBe('/logo.png')
    expect(img.attributes('alt')).toBe('')
    expect(img.classes()).toContain('size-1/5')
    expect(withIcon.get('svg').attributes('viewBox')).not.toBe(plain.get('svg').attributes('viewBox'))
    expect(plain.find('img').exists()).toBe(false)
  })

  it('shows Download only when asked, and saves qr-code.svg', async () => {
    expect(mountIt().find('button').exists()).toBe(false)
    const create = vi.fn(() => 'blob:x')
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('qr-code.svg')
    })
    const w = mountIt({ download: true })
    expect(w.get('button').text()).toBe('Download')
    await w.get('button').trigger('click')
    expect(click).toHaveBeenCalledTimes(1)
    expect(create).toHaveBeenCalledTimes(1)
    click.mockRestore()
  })

  it('matches its contract', () => {
    expectContract(IQrCode, 'qr-code')
  })
})
