import { describe, expect, it, vi } from 'vitest'
import { watchImage } from '../src/image.ts'

const fake = (props: Partial<HTMLImageElement>) => Object.assign(document.createElement('img'), props)
const stub = (img: HTMLImageElement, complete: boolean, naturalWidth: number, currentSrc: string) => {
  Object.defineProperty(img, 'complete', { value: complete, configurable: true })
  Object.defineProperty(img, 'naturalWidth', { value: naturalWidth, configurable: true })
  Object.defineProperty(img, 'currentSrc', { value: currentSrc, configurable: true })
  return img
}

describe('watchImage', () => {
  it('reports loaded at once for a complete image', () => {
    const on = vi.fn()
    watchImage(stub(fake({}), true, 640, '/a.png'), on)
    expect(on).toHaveBeenCalledWith('loaded')
  })

  it('reports error for a complete broken image', () => {
    const on = vi.fn()
    watchImage(stub(fake({}), true, 0, '/missing.png'), on)
    expect(on).toHaveBeenCalledWith('error')
  })

  it('waits for load and error events otherwise', () => {
    const on = vi.fn()
    const img = stub(fake({}), false, 0, '')
    watchImage(img, on)
    expect(on).not.toHaveBeenCalled()
    img.dispatchEvent(new Event('load'))
    expect(on).toHaveBeenLastCalledWith('loaded')
    img.dispatchEvent(new Event('error'))
    expect(on).toHaveBeenLastCalledWith('error')
  })

  it('cleanup removes the listeners', () => {
    const on = vi.fn()
    const img = stub(fake({}), false, 0, '')
    watchImage(img, on)()
    img.dispatchEvent(new Event('load'))
    expect(on).not.toHaveBeenCalled()
  })
})
