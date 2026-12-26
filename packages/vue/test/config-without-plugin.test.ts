import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { IEmpty, IInput, ISPA_ELEMENT_CONFIG } from '../src/index'

describe('components imported one by one, without the plugin', () => {
  it('work with no options at all', () => {
    expect(mount(IInput, { props: { modelValue: 'a' } }).find('input').element.value).toBe('a')
  })

  it('keep the defaults of the options the application leaves out', () => {
    const provide = { [ISPA_ELEMENT_CONFIG as symbol]: { t: (key: string, fallback: string) => (key === 'ispa.empty.title' ? 'Chưa có dữ liệu' : fallback) } }
    // An input outside a form item asks the `formField` option for one, which this application did not give.
    expect(mount(IInput, { props: { modelValue: 'a' }, global: { provide } }).find('input').element.value).toBe('a')
    expect(mount(IEmpty, { global: { provide } }).text()).toContain('Chưa có dữ liệu')
  })
})
