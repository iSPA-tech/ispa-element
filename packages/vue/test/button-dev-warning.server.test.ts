// @vitest-environment node
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, expect, it, vi } from 'vitest'
import IButton from '../src/components/i-button.vue'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

it('warns on a server without a window, and renders what a valid button renders', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubEnv('NODE_ENV', 'development')
  const render = (variant: string, size: string) => renderToString(createSSRApp({ render: () => h(IButton, { variant, size }, () => 'Save') }))
  expect(typeof window).toBe('undefined')
  expect(await render('nonsense', 'xl')).toBe(await render('gray', 'base'))
  expect(warn.mock.calls.filter((call) => String(call[0]).startsWith('[ispa-element]'))).toHaveLength(2)
})
