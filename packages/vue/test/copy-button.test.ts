import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ICopyButton, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const writeText = vi.fn()
beforeEach(() => {
  vi.useFakeTimers()
  writeText.mockReset().mockResolvedValue(undefined)
  Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
  vi.stubGlobal('navigator', { clipboard: { writeText } })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const mountCopy = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  mount(ICopyButton, { props: { value: 'sk_live_123', ...props }, slots, attachTo: document.body, global: { plugins: [IspaElement], stubs: { IIcon: true } } })
const flush = async () => {
  await vi.advanceTimersByTimeAsync(0)
}

describe('ICopyButton', () => {
  it('copies the value, shows Copied, announces it and restores after the timeout', async () => {
    const w = mountCopy({ timeout: 2000 })
    expect(w.get('button').text()).toBe('Copy')
    await w.get('button').trigger('click')
    await flush()
    expect(writeText).toHaveBeenCalledWith('sk_live_123')
    expect(w.get('button').text()).toBe('Copied')
    expect(w.get('[aria-live="polite"]').text()).toBe('Copied')
    await vi.advanceTimersByTimeAsync(2000)
    expect(w.get('button').text()).toBe('Copy')
    expect(w.get('[aria-live="polite"]').text()).toBe('')
  })

  it('copies the text of the target element when there is no value', async () => {
    document.body.insertAdjacentHTML('beforeend', '<code id="cmd">npm i @ispa-tech/element-vue</code>')
    const w = mountCopy({ value: '', target: '#cmd' })
    await w.get('button').trigger('click')
    await flush()
    expect(writeText).toHaveBeenCalledWith('npm i @ispa-tech/element-vue')
  })

  it('value wins over target', async () => {
    document.body.insertAdjacentHTML('beforeend', '<code id="cmd">other</code>')
    await mountCopy({ target: '#cmd' }).get('button').trigger('click')
    await flush()
    expect(writeText).toHaveBeenCalledWith('sk_live_123')
  })

  it('emits copy with the string', async () => {
    const w = mountCopy()
    await w.get('button').trigger('click')
    await flush()
    expect(w.emitted('copy')![0]).toEqual(['sk_live_123'])
  })

  it('failure shows the failed label, emits error and selects the target', async () => {
    document.body.insertAdjacentHTML('beforeend', '<code id="cmd">npm i x</code>')
    writeText.mockRejectedValue(new Error('denied'))
    Object.defineProperty(document, 'execCommand', { value: vi.fn().mockReturnValue(false), configurable: true })
    const w = mountCopy({ value: '', target: '#cmd' })
    await w.get('button').trigger('click')
    await flush()
    expect(w.get('button').text()).toBe('Copy failed, select the text')
    expect(w.emitted('error')).toHaveLength(1)
    expect(String(window.getSelection())).toBe('npm i x')
  })

  it('a second press restarts the timer', async () => {
    const w = mountCopy({ timeout: 2000 })
    await w.get('button').trigger('click')
    await flush()
    await vi.advanceTimersByTimeAsync(1500)
    await w.get('button').trigger('click')
    await flush()
    await vi.advanceTimersByTimeAsync(1500)
    expect(w.get('button').text()).toBe('Copied')
    await vi.advanceTimersByTimeAsync(600)
    expect(w.get('button').text()).toBe('Copy')
  })

  it('disabled does nothing', async () => {
    const w = mount(ICopyButton, { props: { value: 'x' }, attrs: { disabled: true }, global: { plugins: [IspaElement], stubs: { IIcon: true } } })
    await w.get('button').trigger('click')
    await flush()
    expect(writeText).not.toHaveBeenCalled()
  })

  it('a slot replaces the visible label and label names the button', () => {
    const w = mountCopy({ label: 'Copy API key' }, { default: '<span class="sr-only">x</span>' })
    expect(w.get('button').attributes('aria-label')).toBe('Copy API key')
  })

  it('copy-button matches its contract', () => {
    expectContract(ICopyButton, 'copy-button')
  })
})

describe('ICopyButton without a target', () => {
  it('shows the value in a selected field when the browser refuses, until the field is left', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    Object.defineProperty(document, 'execCommand', { value: vi.fn().mockReturnValue(false), configurable: true })
    const w = mountCopy({ timeout: 100 })
    await w.get('button').trigger('click')
    await vi.advanceTimersByTimeAsync(500)
    const field = w.get<HTMLTextAreaElement>('[data-part="field"]')
    expect(field.element.value).toBe('sk_live_123')
    expect(document.activeElement).toBe(field.element)
    await field.trigger('blur')
    expect(w.find('[data-part="field"]').exists()).toBe(false)
  })

  it('holds the width of the idle and copied words', () => {
    expect(mountCopy().findAll('[data-part="sizer"]').map((s) => s.attributes('data-text'))).toEqual(['Copy', 'Copied'])
  })
})
