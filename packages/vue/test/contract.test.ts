import path from 'node:path'
import { defineComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { expectContract } from './contract.ts'

const dir = path.resolve(import.meta.dirname, '../../contracts/fixtures')

const good = defineComponent({
  props: { modelValue: { type: Boolean, default: false }, size: { type: String, default: 'md' } },
  emits: ['update:modelValue'],
})

describe('expectContract', () => {
  it('passes for a component that matches', () => {
    expect(() => expectContract(good, 'valid', dir)).not.toThrow()
  })

  it('fails on a wrong default, a missing prop or a missing event', () => {
    const wrongDefault = defineComponent({ props: { modelValue: { type: Boolean, default: true }, size: { type: String, default: 'md' } }, emits: ['update:modelValue'] })
    const noProp = defineComponent({ props: { modelValue: { type: Boolean, default: false } }, emits: ['update:modelValue'] })
    const noEvent = defineComponent({ props: good.props, emits: [] })
    for (const c of [wrongDefault, noProp, noEvent]) expect(() => expectContract(c, 'valid', dir)).toThrow()
  })
})
