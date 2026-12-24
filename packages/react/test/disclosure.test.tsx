import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ICopyButton, IDivider, IQrCode, IReadMore, ISpin } from '../src'

let errors: ReturnType<typeof vi.spyOn>
beforeEach(() => void (errors = vi.spyOn(console, 'error')))
afterEach(() => {
  cleanup()
  // No act() warnings, and no other complaint of React.
  expect(errors).not.toHaveBeenCalled()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('IDivider', () => {
  it('is a separator without text, and reads its text with it', () => {
    const { container, rerender } = render(<IDivider dashed />)
    expect(screen.getByRole('separator').className).toBe('i-divider ispa-divider ispa-divider--rule-dashed')
    rerender(<IDivider orientation="constructor">Or</IDivider>)
    expect(screen.queryByRole('separator')).toBeNull()
    expect(container.firstElementChild!.getAttribute('data-orientation')).toBe('center')
    expect(screen.getByText('Or').className).toBe('ispa-divider__text')
  })
  it('is vertical between inline items; an unknown type is a horizontal line', () => {
    const { rerender } = render(<IDivider type="vertical" />)
    expect(screen.getByRole('separator').getAttribute('aria-orientation')).toBe('vertical')
    rerender(<IDivider type="diagonal" />)
    expect(screen.getByRole('separator').tagName).toBe('DIV')
  })
})

describe('ISpin', () => {
  it('says Loading or its tip, and an unknown size is the default one', () => {
    const { rerender } = render(<ISpin size="huge" />)
    expect(screen.getByRole('status').textContent).toBe('Loading')
    expect(document.querySelector('[data-part="indicator"]')!.className).toContain('ispa-spin__indicator--default')
    rerender(<ISpin tip="Loading orders" />)
    expect(screen.getByRole('status').textContent).toBe('Loading orders')
    rerender(<ISpin spinning={false} />)
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('puts its content out of reach while it spins and gives the focus back', () => {
    const page = (spinning: boolean) => (
      <StrictMode>
        <ISpin spinning={spinning}>
          <button type="button">Save</button>
        </ISpin>
      </StrictMode>
    )
    const { rerender } = render(page(false))
    const button = screen.getByRole('button')
    const content = button.parentElement!
    button.focus()
    rerender(page(true))
    expect(content.hasAttribute('inert')).toBe(true)
    expect(content.getAttribute('aria-busy')).toBe('true')
    button.blur() // what a browser does to inert content
    rerender(page(false))
    expect(content.hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(button)
  })
})

describe('IQrCode', () => {
  it('names the image, and shows the error square for a value that is too long', () => {
    const { rerender } = render(<IQrCode value="hello" download color="pink" />)
    expect(screen.getByRole('img', { name: 'QR code' }).getAttribute('class')).toContain('ispa-qr-code__code')
    expect(document.querySelector('.ispa-qr-code--ink')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Download' })).toBeTruthy()
    rerender(<IQrCode value={'a'.repeat(4000)} download />)
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('This text is too long for a QR code')).toBeTruthy()
  })
})

describe('ICopyButton', () => {
  const clipboard = (write: () => Promise<void>) => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } })
  }
  const click = () => act(async () => void fireEvent.click(screen.getByRole('button')))

  it('copies, says so, and goes back after the timeout', async () => {
    vi.useFakeTimers()
    const write = vi.fn(async () => {})
    const onCopy = vi.fn()
    clipboard(write)
    render(<ICopyButton value="abc" label="Copy key" onCopy={onCopy} timeout={1000} />)
    await click()
    expect(write).toHaveBeenCalledWith('abc')
    expect(onCopy).toHaveBeenCalledWith('abc')
    expect(screen.getByRole('button').textContent).toBe('Copied')
    expect(screen.getByRole('status').textContent).toBe('Copied')
    await act(async () => void vi.advanceTimersByTime(1000))
    expect(screen.getByRole('button', { name: 'Copy key' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('')
  })
  it('says that it failed and calls onError', async () => {
    clipboard(() => Promise.reject(new Error('no')))
    document.execCommand = () => false
    const onError = vi.fn()
    render(<ICopyButton value="abc" onError={onError} />)
    await click()
    expect(onError).toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toBe('Copy failed, select the text')
  })
  it('keeps the name of a button with its own content, and ignores looks it does not have', () => {
    const { rerender } = render(
      <ICopyButton label="Copy link" variant="primary-off">
        <span>icon only</span>
      </ICopyButton>,
    )
    const button = screen.getByRole('button', { name: 'Copy link' })
    expect(document.querySelector('.ispa-copy-button--default')).not.toBeNull()
    expect(button.hasAttribute('disabled')).toBe(false)
    rerender(<ICopyButton disabled variant="primary" />)
    expect(screen.getByRole('button').hasAttribute('disabled')).toBe(true)
    expect(document.querySelector('.ispa-copy-button--primary-off')).not.toBeNull()
  })
})

describe('IReadMore', () => {
  const sizes = (scroll: number) => {
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(scroll)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(40)
  }
  it('has no button for text that fits', () => {
    sizes(40)
    render(<IReadMore>Short</IReadMore>)
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('opens and closes cut text', () => {
    sizes(200)
    render(
      <StrictMode>
        <IReadMore lines={2}>Long</IReadMore>
      </StrictMode>,
    )
    const button = screen.getByRole('button', { name: 'Read more' })
    expect(button.getAttribute('aria-expanded')).toBe('false')
    const body = document.getElementById(button.getAttribute('aria-controls')!)!
    expect(body.style.getPropertyValue('--lines')).toBe('2')
    fireEvent.click(button)
    expect(screen.getByRole('button', { name: 'Show less' }).getAttribute('aria-expanded')).toBe('true')
    expect(body.className).toContain('ispa-read-more__body--expanded')
    fireEvent.click(button)
    expect(body.className).toContain('ispa-read-more__body--collapsed')
  })
})
