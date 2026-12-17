import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from './alpine.ts'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

const html = '<div x-data="ispaAppDownload"><a data-store="ios" href="#">iOS</a></div>'

describe('ispaAppDownload', () => {
  it('writes the platform of the visitor to data-platform', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) Mobile/15E148 Safari/604.1')
    const host = await mount(html)
    expect((host.firstElementChild as HTMLElement).dataset.platform).toBe('ios')
  })

  it('says other on a desktop', async () => {
    const host = await mount(html)
    expect((host.firstElementChild as HTMLElement).dataset.platform).toBe('other')
  })
})
