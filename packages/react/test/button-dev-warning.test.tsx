import { loadContract } from '@ispa-tech/element-contracts'
import { act, cleanup, render } from '@testing-library/react'
import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { IButton } from '../src'

const { props } = loadContract('button').api
const values = (prop: 'variant' | 'size') => props[prop]!.values as string[]
// The React button has no raw palette colours: they are in the contract for the Vue pages that already use them.
const PALETTE = /^(?:gray|red|yellow|green|blue|indigo|purple|pink|(?:solid|outline)-\w+)$/

let warn: MockInstance
beforeEach(() => {
  // The warning is for a development server only, and a test run is not one.
  vi.stubEnv('NODE_ENV', 'development')
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  warn.mockRestore()
})

const classes = (given: Record<string, string>) => {
  const { container, unmount } = render(<IButton {...given}>Save</IButton>)
  const found = container.firstElementChild!.className
  unmount()
  return found
}
const messages = () => warn.mock.calls.map((call) => String(call[0]))
const supported = (message: string) => message.match(/Supported values: (.*)\.$/)![1]!.split(', ')

describe('the development warning of IButton', () => {
  it('names a wrong variant and lists the values the React button has', () => {
    const wrong = classes({ variant: 'primry' })
    expect(messages()).toHaveLength(1)
    expect(messages()[0]).toContain('[ispa-element] IButton: unknown variant "primry". "default" is used.')
    expect(supported(messages()[0]!).sort()).toEqual(values('variant').filter((value) => !PALETTE.test(value)).sort())
    expect(wrong).toBe(classes({ variant: 'default' }))
  })

  it('names a wrong size and lists the sizes of the contract', () => {
    const wrong = classes({ size: 'small' })
    expect(messages()).toHaveLength(1)
    expect(messages()[0]).toContain('[ispa-element] IButton: unknown size "small". "base" is used.')
    expect(supported(messages()[0]!).sort()).toEqual([...values('size')].sort())
    expect(wrong).toBe(classes({ size: 'base' }))
  })

  it('warns once for a wrong value, not for each button or render', () => {
    const view = (variant: string) => (
      <StrictMode>
        <IButton variant={variant}>One</IButton>
        <IButton variant={variant}>Two</IButton>
      </StrictMode>
    )
    const { rerender } = render(view('twice'))
    rerender(view('twice'))
    rerender(view('primary'))
    rerender(view('twice'))
    expect(messages()).toHaveLength(1)
    rerender(view('thrice'))
    expect(messages()).toHaveLength(2)
  })

  it('never warns for a supported value, or for a value that is not set', () => {
    for (const variant of values('variant').filter((value) => !PALETTE.test(value))) {
      classes({ variant })
      render(<IButton variant={variant} danger>Delete</IButton>)
    }
    for (const size of values('size')) classes({ size })
    classes({ variant: '', size: '' })
    render(<IButton>Save</IButton>)
    expect(messages()).toEqual([])
  })

  it.each(['production', 'test'])('is silent when NODE_ENV is %s', (mode) => {
    vi.stubEnv('NODE_ENV', mode)
    classes({ variant: `quiet-${mode}`, size: `quiet-${mode}` })
    expect(messages()).toEqual([])
  })

  it('is silent, and the button renders, on a page without a bundler', () => {
    vi.stubGlobal('process', undefined)
    const html = renderToString(<IButton variant="no-process" size="no-process">Save</IButton>)
    vi.unstubAllGlobals()
    expect(html).toContain('<button')
    expect(messages()).toEqual([])
  })

  it('hydrates the markup of a server without a mismatch', async () => {
    const page = <IButton variant="from-server" size="from-server">Save</IButton>
    const host = document.body.appendChild(document.createElement('div'))
    host.innerHTML = renderToString(page)
    const before = host.innerHTML
    const failed = vi.fn()
    const root = await act(async () => hydrateRoot(host, page, { onRecoverableError: failed }))
    expect(host.innerHTML).toBe(before)
    expect(failed).not.toHaveBeenCalled()
    expect(messages()).toHaveLength(2)
    await act(async () => root.unmount())
    host.remove()
  })
})
