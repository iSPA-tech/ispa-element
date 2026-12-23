import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyText } from '../src/copy.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
  document.body.innerHTML = ''
})

const secure = (value: boolean) => Object.defineProperty(window, 'isSecureContext', { value, configurable: true })

describe('copyText', () => {
  it('leaves the clipboard alone when the text is empty, and says it failed', async () => {
    const writeText = vi.fn()
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    expect(await copyText('')).toBe(false)
    expect(writeText).not.toHaveBeenCalled()
  })
  it('uses clipboard.writeText in a secure context', async () => {
    secure(true)
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    expect(await copyText('abc')).toBe(true)
    expect(writeText).toHaveBeenCalledWith('abc')
  })

  it('falls back to execCommand when the clipboard API is missing', async () => {
    secure(false)
    vi.stubGlobal('navigator', {})
    const exec = vi.fn().mockReturnValue(true)
    Object.defineProperty(document, 'execCommand', { value: exec, configurable: true })
    expect(await copyText('abc')).toBe(true)
    expect(exec).toHaveBeenCalledWith('copy')
  })

  it('falls back when writeText rejects', async () => {
    secure(true)
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } })
    const exec = vi.fn().mockReturnValue(true)
    Object.defineProperty(document, 'execCommand', { value: exec, configurable: true })
    expect(await copyText('abc')).toBe(true)
  })

  it('resolves false when both routes fail', async () => {
    secure(false)
    vi.stubGlobal('navigator', {})
    Object.defineProperty(document, 'execCommand', { value: vi.fn().mockReturnValue(false), configurable: true })
    expect(await copyText('abc')).toBe(false)
  })

  it('removes its temporary textarea', async () => {
    secure(false)
    vi.stubGlobal('navigator', {})
    Object.defineProperty(document, 'execCommand', { value: vi.fn().mockReturnValue(true), configurable: true })
    await copyText('abc')
    expect(document.querySelector('textarea')).toBeNull()
  })
})
