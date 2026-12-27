import { loadContract } from '@ispa-tech/element-contracts'
import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { IButton } from '../src/index.ts'

const { props } = loadContract('button').api
const values = (prop: 'variant' | 'size') => props[prop]!.values as string[]
const stored = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../contracts/registry/vue/button.json'), 'utf8'))

let warn: MockInstance
beforeEach(() => {
  // The warning is for a development server only, and a test run is not one.
  vi.stubEnv('NODE_ENV', 'development')
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  warn.mockRestore()
})

const button = (given: Record<string, unknown>) => mount(IButton, { props: given, slots: { default: 'Save' } })
const messages = () => warn.mock.calls.map((call) => String(call[0]))
const supported = (message: string) => message.match(/Supported values: (.*)\.$/)![1]!.split(', ')

describe('the development warning of IButton', () => {
  it.each([
    ['variant', 'primry', 'gray'],
    ['size', 'small', 'base'],
  ] as const)('names a wrong %s, the value used instead and the supported values', (prop, value, fallback) => {
    const wrong = button({ [prop]: value })
    expect(messages()).toHaveLength(1)
    expect(messages()[0]).toContain(`[ispa-element] IButton: unknown ${prop} "${value}". "${fallback}" is used.`)
    // The list the component really accepts is the list of the contract and of the stored registry.
    expect(supported(messages()[0]!).sort()).toEqual([...values(prop)].sort())
    expect(supported(messages()[0]!).sort()).toEqual([...stored.contract.props[prop].values].sort())
    expect(wrong.classes()).toEqual(button({ [prop]: fallback }).classes())
  })

  it('warns once for a wrong value, not for each button or render', async () => {
    const first = button({ variant: 'twice' })
    button({ variant: 'twice' })
    await first.setProps({ loading: true })
    await first.setProps({ variant: 'primary' })
    await first.setProps({ variant: 'twice' })
    expect(messages()).toHaveLength(1)
    await first.setProps({ variant: 'thrice' })
    await nextTick()
    expect(messages()).toHaveLength(2)
  })

  it('counts a variant and a size of the same name apart', () => {
    button({ variant: 'huge', size: 'huge' })
    expect(messages()).toHaveLength(2)
  })

  it('never warns for a supported value, or for a value that is not set', () => {
    for (const variant of values('variant')) button({ variant })
    for (const size of values('size')) button({ size })
    for (const empty of [undefined, null, '']) button({ variant: empty, size: empty })
    expect(messages()).toEqual([])
  })

  it('takes `constructor` for a wrong name', () => {
    button({ variant: 'constructor', size: 'constructor' })
    expect(messages()).toHaveLength(2)
  })

  it.each(['production', 'test'])('is silent when NODE_ENV is %s', (mode) => {
    vi.stubEnv('NODE_ENV', mode)
    button({ variant: `quiet-${mode}`, size: `quiet-${mode}` })
    expect(messages()).toEqual([])
  })

  it('is silent, and the button renders, on a page without a bundler', () => {
    vi.stubGlobal('process', undefined)
    const wrapper = button({ variant: 'no-process', size: 'no-process' })
    vi.unstubAllGlobals()
    expect(wrapper.element.tagName).toBe('BUTTON')
    expect(messages()).toEqual([])
  })

  it('hydrates the markup of a server without a mismatch', async () => {
    const page = () => h(IButton, { variant: 'from-server', size: 'from-server' }, () => 'Save')
    const html = await renderToString(createSSRApp({ render: page }))
    const host = document.body.appendChild(document.createElement('div'))
    host.innerHTML = html
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const before = host.innerHTML
    const app = createSSRApp({ render: page })
    app.mount(host)
    expect(host.innerHTML).toBe(before)
    expect([...messages(), ...error.mock.calls.map(String)].filter((text) => /hydrat/i.test(text))).toEqual([])
    // The server has said it; the page does not say it again in the same process.
    expect(messages()).toHaveLength(2)
    app.unmount()
    host.remove()
    error.mockRestore()
  })
})
