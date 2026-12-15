import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from './alpine.ts'

const writeText = vi.fn()
beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined)
  Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
  vi.stubGlobal('navigator', { clipboard: { writeText } })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const html = (options = "{ value: 'sk_live_123', timeout: 1000 }") =>
  `<span x-data="ispaCopyButton(${options})" data-labels='{"idle":"Copy","copied":"Copied","failed":"Copy failed, select the text"}' data-state="idle"><button type="button" @click="run()"><span data-part="label" x-text="label">Copy</span></button><span data-part="live-region" role="status" aria-live="polite" x-text="announcement"></span></span>`

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms))

describe('ispaCopyButton', () => {
  it('copies the value, shows Copied and announces it', async () => {
    const host = await mount(html())
    host.querySelector('button')!.click()
    await tick(60)
    expect(writeText).toHaveBeenCalledWith('sk_live_123')
    expect(host.querySelector('[data-part="label"]')!.textContent).toBe('Copied')
    expect(host.querySelector('[data-part="live-region"]')!.textContent).toBe('Copied')
    expect((host.firstElementChild as HTMLElement).dataset.state).toBe('copied')
  })

  it('goes back to Copy after the timeout', async () => {
    const host = await mount(html())
    host.querySelector('button')!.click()
    await tick(60)
    await tick(1100)
    expect(host.querySelector('[data-part="label"]')!.textContent).toBe('Copy')
    expect(host.querySelector('[data-part="live-region"]')!.textContent).toBe('')
  })

  it('copies the target text and reports failure with the failed label', async () => {
    document.body.insertAdjacentHTML('beforeend', '<code id="cmd">npm i x</code>')
    writeText.mockRejectedValue(new Error('denied'))
    Object.defineProperty(document, 'execCommand', { value: vi.fn().mockReturnValue(false), configurable: true })
    const host = await mount(html("{ target: '#cmd', timeout: 1000 }"))
    host.querySelector('button')!.click()
    await tick(60)
    expect(host.querySelector('[data-part="label"]')!.textContent).toBe('Copy failed, select the text')
    expect(String(window.getSelection())).toBe('npm i x')
  })

  it('dispatches ispa-copy with the string', async () => {
    const host = await mount(html())
    const seen: string[] = []
    host.firstElementChild!.addEventListener('ispa-copy', (e) => seen.push((e as CustomEvent).detail.text))
    host.querySelector('button')!.click()
    await tick(60)
    expect(seen).toEqual(['sk_live_123'])
  })
})
