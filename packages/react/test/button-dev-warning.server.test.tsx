// @vitest-environment node
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { IButton } from '../src/components/i-button'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

it('warns on a server without a window, and renders what a valid button renders', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubEnv('NODE_ENV', 'development')
  const html = (variant: string, size: string) => renderToString(createElement(IButton, { variant, size }, 'Save'))
  expect(typeof window).toBe('undefined')
  expect(html('nonsense', 'xl')).toBe(html('default', 'base'))
  expect(warn).toHaveBeenCalledTimes(2)
})
