import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import * as core from '@ispa-tech/element-core'
import { applyTheme, IspaElement, readTheme, useIspaConfig, type IspaElementOptions } from '../src/index.ts'

function probe(options?: IspaElementOptions) {
  let config!: ReturnType<typeof useIspaConfig>
  const Probe = defineComponent({
    setup() {
      config = useIspaConfig()
      return () => h('div')
    },
  })
  mount(Probe, { global: { plugins: options ? [[IspaElement, options]] : [IspaElement] } })
  return config
}

describe('IspaElement plugin', () => {
  it('install provides defaults', () => {
    const c = probe()
    expect(c.t('x', 'Fallback')).toBe('Fallback')
    expect(c.locale()).toBe('en-US')
    expect(c.icons).toEqual({})
    expect(c.router).toBe(false)
  })

  it('install merges options', () => {
    const c = probe({ locale: () => 'vi-VN', icons: { close: 'M0 0' } })
    expect(c.locale()).toBe('vi-VN')
    expect(c.t('x', 'Fallback')).toBe('Fallback')
    expect(c.icons).toEqual({ close: 'M0 0' })
  })

  it('useIspaConfig returns defaults without the plugin', () => {
    let config!: ReturnType<typeof useIspaConfig>
    mount(defineComponent({ setup() { config = useIspaConfig(); return () => h('div') } }))
    expect(config.locale()).toBe('en-US')
  })
})

describe('the theme at start-up', () => {
  it('is applied with the functions of the adapter, which are those of the core', () => {
    expect([applyTheme, readTheme]).toEqual([core.applyTheme, core.readTheme])
  })
})
