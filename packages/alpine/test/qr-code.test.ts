import { afterEach, describe, expect, it, vi } from 'vitest'
import { qrMatrix } from '@ispa-tech/element-core'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = (value: string, ecc = 'M') => `
<div data-state="loading" x-data='ispaQrCode({ value: ${JSON.stringify(value)}, ecc: "${ecc}" })'>
  <svg role="img" aria-label="QR code" viewBox="0 0 1 1" x-show="ready" x-bind:view-box.camel="box"><path x-bind:d="d" /></svg>
  <div data-part="error" style="display: none" x-show="failed">Too long</div>
  <button type="button" x-on:click="save()">Download</button>
</div>`

describe('ispaQrCode', () => {
  it('draws the code into the path and the viewBox', async () => {
    const host = await mount(html('https://example.com/ve/1'))
    const side = qrMatrix('https://example.com/ve/1')!.length + 8
    expect(host.querySelector('svg')!.getAttribute('viewBox')).toBe(`0 0 ${side} ${side}`)
    expect(host.querySelector('path')!.getAttribute('d')).toMatch(/^M\d+ \d+h\d+v1H\d+z/)
    expect((host.firstElementChild as HTMLElement).dataset.state).toBe('ready')
    expect((host.querySelector('[data-part="error"]') as HTMLElement).style.display).toBe('none')
  })

  it('shows the error square for text that is too long, without throwing', async () => {
    const host = await mount(html('a'.repeat(4000)))
    expect((host.firstElementChild as HTMLElement).dataset.state).toBe('error')
    expect((host.querySelector('[data-part="error"]') as HTMLElement).style.display).not.toBe('none')
    expect(host.querySelector('path')!.getAttribute('d')).toBeFalsy()
  })

  it('encodes Vietnamese text as UTF-8', async () => {
    const host = await mount(html('Xin chào Việt Nam'))
    expect(host.querySelector('path')!.getAttribute('d')).toBeTruthy()
  })

  it('Download saves qr-code.svg', async () => {
    Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('qr-code.svg')
    })
    const host = await mount(html('https://example.com'))
    host.querySelector('button')!.click()
    await flush()
    expect(click).toHaveBeenCalledTimes(1)
    click.mockRestore()
  })
})
