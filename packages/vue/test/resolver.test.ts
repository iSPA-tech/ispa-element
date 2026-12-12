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
