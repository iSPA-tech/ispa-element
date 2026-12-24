import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'

const writeText = vi.fn(async (_text: string) => {})
const make = (attrs: string) => {
  document.body.insertAdjacentHTML('beforeend', `<ispa-copy-button ${attrs}></ispa-copy-button>`)
  const el = document.body.lastElementChild as HTMLElement
  return { el, button: el.querySelector('button')!, live: el.querySelector('[role="status"]')! }
}
const press = async (button: HTMLElement) => {
  button.click()
  await vi.advanceTimersByTimeAsync(0)
}
beforeEach(() => {
  vi.useFakeTimers()
  writeText.mockReset().mockResolvedValue()
  // The clipboard is there on a secure page only.
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
})
afterEach(() => {
  document.body.innerHTML = ''
  vi.useRealTimers()
})

describe('<ispa-copy-button>', () => {
  it('copies the value, says so for a moment, and tells the page', async () => {
    const { el, button, live } = make('value="key" label="Copy key" copied-label="Done"')
    const heard = vi.fn((event: Event) => (event as CustomEvent<string>).detail)
    document.body.addEventListener('ispa:copy', heard, { once: true })
    expect(button.textContent!.trim()).toBe('Copy key')
    await press(button)
    expect(writeText).toHaveBeenCalledWith('key')
    expect(heard).toHaveReturnedWith('key')
    expect([el.dataset.state, button.textContent!.trim(), live.textContent]).toEqual(['copied', 'Done', 'Done'])
    expect(el.classList).toContain('ispa-copy-button--copied')
    await vi.advanceTimersByTimeAsync(2000)
    expect([el.dataset.state, button.textContent!.trim(), live.textContent]).toEqual(['idle', 'Copy key', ''])
  })

  it('copies the text of another element', async () => {
    document.body.innerHTML = '<code id="cmd">npm i</code>'
    await press(make('target="#cmd"').button)
    expect(writeText).toHaveBeenCalledWith('npm i')
  })

  it('says when it failed', async () => {
    writeText.mockRejectedValue(new Error('no'))
    // The old way is not there either.
    Object.assign(document, { execCommand: () => false })
    const { el, button } = make('value="key" failed-label="Select it"')
    const failed = vi.fn()
    el.addEventListener('ispa:copy-failed', failed)
    await press(button)
    expect(failed).toHaveBeenCalledOnce()
    expect([el.dataset.state, button.textContent!.trim()]).toEqual(['failed', 'Select it'])
  })

  it('has a name without a visible label', () => {
    const { button } = make('value="key" label="Copy key" icon-only')
    expect([button.getAttribute('aria-label'), button.textContent!.trim()]).toEqual(['Copy key', ''])
  })

  it('follows its attributes, keeps the classes of the page, and does not take a disabled look from them', () => {
    const { el, button } = make('class="mine" value="key"')
    el.setAttribute('variant', 'primary')
    expect([...el.classList]).toEqual(expect.arrayContaining(['mine', 'ispa-copy-button', 'ispa-copy-button--primary']))
    expect(el.classList).not.toContain('ispa-copy-button--default')
    el.setAttribute('disabled', '')
    expect(button.disabled).toBe(true)
    expect(el.classList).toContain('ispa-copy-button--primary-off')
    el.removeAttribute('disabled')
    el.setAttribute('variant', 'primary-off')
    expect(el.classList).toContain('ispa-copy-button--default')
  })

  it('shows a label as text', () => {
    const { button } = make('value="key" label="&lt;b&gt;x&lt;/b&gt;"')
    expect(button.querySelector('b')).toBeNull()
  })
})
