import { describe, expect, it } from 'vitest'
import { IspaElementResolver } from '../src/index.ts'

describe('IspaElementResolver', () => {
  const resolve = IspaElementResolver(['ISegmented', 'IButton'])

  it('resolver maps kebab and pascal names', () => {
    expect(resolve('i-segmented')).toEqual({ name: 'ISegmented', from: '@ispa-tech/element-vue' })
    expect(resolve('ISegmented')).toEqual({ name: 'ISegmented', from: '@ispa-tech/element-vue' })
  })

  it('returns undefined for names the package does not export', () => {
    expect(resolve('a-button')).toBeUndefined()
    expect(resolve('IUnknown')).toBeUndefined()
    expect(resolve('i-unknown')).toBeUndefined()
  })

  it('defaults to the exported components', () => {
    const fromPackage = IspaElementResolver()
    expect(fromPackage('i-button')).toEqual({ name: 'IButton', from: '@ispa-tech/element-vue' })
    expect(fromPackage('i-box')).toEqual({ name: 'IBox', from: '@ispa-tech/element-vue' })
    expect(fromPackage('i-not-exported')).toBeUndefined()
  })
})

// A Vite config runs in Node, which cannot load a .vue file: the resolver entry must not reach a component.
describe('@ispa-tech/element-vue/resolver', () => {
  it('lists exactly the exported components', async () => {
    const { COMPONENT_NAMES } = await import('../src/component-names.ts')
    const components = await import('../src/components/index.ts')
    expect([...COMPONENT_NAMES]).toEqual(Object.keys(components).sort())
  })

  it('imports nothing but the name list', async () => {
    const { readFileSync } = await import('node:fs')
    const path = await import('node:path')
    const read = (file: string) => readFileSync(path.resolve(import.meta.dirname, '../src', file), 'utf8')
    expect([...read('resolver.ts').matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['./component-names'])
    expect(read('component-names.ts')).not.toMatch(/\bimport\b/)
  })

  it('is a package entry', async () => {
    const { readFileSync } = await import('node:fs')
    const path = await import('node:path')
    const pkg = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../package.json'), 'utf8'))
    expect(pkg.exports['./resolver']).toBe('./src/resolver.ts')
    // `require` too: a vite.config.js in a project without "type": "module" is loaded as CommonJS.
    expect(pkg.publishConfig.exports['./resolver']).toEqual({ types: './dist/resolver.d.ts', import: './dist/resolver.js', require: './dist/resolver.cjs' })
  })
})
