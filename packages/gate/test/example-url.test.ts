import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllEnvs())

async function urls(adapter?: string, preset?: string) {
  vi.resetModules()
  vi.stubEnv('GATE_ADAPTER', adapter)
  vi.stubEnv('GATE_PRESET', preset)
  return (await import('../src/checks.ts')).exampleUrl
}

it('gives each adapter its page', async () => {
  expect((await urls())('badge/basic')).toBe('/?example=badge/basic&theme=light&motion=calm&dir=ltr')
  expect((await urls('blade'))('badge/basic', 'dark')).toBe('/blade/badge/basic.html?theme=dark&motion=calm&dir=ltr')
  expect((await urls('react'))('badge/basic')).toBe('/react.html?example=badge/basic&theme=light&motion=calm&dir=ltr')
  expect((await urls('nope'))('badge/basic')).toContain('/?example=')
})

it('adds the look and the hostile page', async () => {
  expect((await urls('react', 'expressive'))('badge/basic', 'dark', true)).toBe('/react.html?example=badge/basic&theme=dark&motion=expressive&look=expressive&dir=ltr&hostile=1')
})
