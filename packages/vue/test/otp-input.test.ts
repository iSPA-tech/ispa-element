import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import { IOtpInput, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

const mountO = (props: Record<string, unknown> = {}) => mount(IOtpInput, { props, attachTo: document.body, global: { plugins: [IspaElement] } })
const field = (w: ReturnType<typeof mountO>) => w.get('input')
const cells = (w: ReturnType<typeof mountO>) => w.findAll('[data-part="cell"]')
const type = async (w: ReturnType<typeof mountO>, value: string) => {
  const input = field(w)
  ;(input.element as HTMLInputElement).value = value
  await input.trigger('input')
}
const paste = async (w: ReturnType<typeof mountO>, text: string) => {
  const event = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown }
  event.clipboardData = { getData: () => text }
  field(w).element.dispatchEvent(event)
  await nextTick()
}

describe('IOtpInput', () => {
  it('is one real input with autocomplete one-time-code, inputmode numeric and maxlength', () => {
    const w = mountO()
    expect(w.findAll('input')).toHaveLength(1)
    expect(field(w).attributes('autocomplete')).toBe('one-time-code')
    expect(field(w).attributes('inputmode')).toBe('numeric')
    expect(field(w).attributes('maxlength')).toBe('6')
    expect(field(w).attributes('aria-label')).toBe('Verification code')
    const alpha = mountO({ kind: 'alphanumeric', length: 4 })
    expect(field(alpha).attributes('inputmode')).toBe('text')
    expect(field(alpha).attributes('maxlength')).toBe('4')
  })

  it('cells are aria-hidden and show the characters', async () => {
    const w = mountO({ modelValue: '12' })
    expect(cells(w)).toHaveLength(6)
    expect(cells(w).every((c) => c.attributes('aria-hidden') === 'true')).toBe(true)
    expect(cells(w).map((c) => c.text())).toEqual(['1', '2', '', '', '', ''])
  })

  it('pasting "12 34-56" fills six cells', async () => {
    const w = mountO()
    await paste(w, '12 34-56')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['123456'])
    expect(cells(w).map((c) => c.text()).join('')).toBe('123456')
    expect((field(w).element as HTMLInputElement).value).toBe('123456')
  })

  it('typing a letter in numeric mode is dropped', async () => {
    const w = mountO()
    await type(w, '1a2')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['12'])
    expect((field(w).element as HTMLInputElement).value).toBe('12')
  })

  it('alphanumeric upper-cases', async () => {
    const w = mountO({ kind: 'alphanumeric' })
    await type(w, 'ab1')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['AB1'])
  })

  it('complete fires once at length and again only after an edit and re-completion', async () => {
    const w = mountO()
    await type(w, '123456')
    expect(w.emitted('complete')).toEqual([['123456']])
    await type(w, '123456')
    expect(w.emitted('complete')).toHaveLength(1)
    await type(w, '12345')
    expect(w.emitted('complete')).toHaveLength(1)
    await type(w, '123455')
    expect(w.emitted('complete')).toEqual([['123456'], ['123455']])
    await type(w, '12345')
    await type(w, '123455')
    expect(w.emitted('complete')).toHaveLength(3)
  })

  it('masked shows dots but the input value is real', async () => {
    const w = mountO({ modelValue: '123', masked: true })
    expect(cells(w).map((c) => c.text()).slice(0, 4)).toEqual(['•', '•', '•', ''])
    expect((field(w).element as HTMLInputElement).value).toBe('123')
  })

  it('disabled and invalid reflect on the input', () => {
    const w = mountO({ disabled: true, invalid: true })
    expect(field(w).attributes('disabled')).toBeDefined()
    expect(field(w).attributes('aria-invalid')).toBe('true')
  })

  it('name posts the full value', () => {
    expect(field(mountO({ name: 'code', modelValue: '123456' })).attributes('name')).toBe('code')
  })

  it('marks the cell that takes the next character while focused', async () => {
    const w = mountO({ modelValue: '12' })
    await field(w).trigger('focus')
    expect(cells(w)[2]!.attributes('data-active')).toBe('true')
    expect(cells(w)[0]!.attributes('data-active')).toBeUndefined()
    await field(w).trigger('blur')
    expect(cells(w).some((c) => c.attributes('data-active') === 'true')).toBe(false)
  })

  it('follows modelValue from outside and survives junk', async () => {
    const w = mountO({ modelValue: '1' })
    await w.setProps({ modelValue: '9876' })
    expect(cells(w).map((c) => c.text()).join('')).toBe('9876')
    await w.setProps({ modelValue: 'zz--!!' })
    expect(cells(w).map((c) => c.text()).join('')).toBe('')
    expect(mountO({ length: 0 }).html()).not.toContain('NaN')
  })

  it('autofocus focuses the field on mount', () => {
    expect(document.activeElement).not.toBe(null)
    const w = mountO({ autofocus: true })
    expect(document.activeElement).toBe(field(w).element)
  })

  it('matches its contract', () => {
    expectContract(IOtpInput, 'otp-input')
  })
})

it('complete fires again for the same code after the page cleared it', async () => {
  const w = mountO({ modelValue: '' })
  await type(w, '123456')
  await w.setProps({ modelValue: '123456' })
  await w.setProps({ modelValue: '' })
  await type(w, '123456')
  expect(w.emitted('complete')).toEqual([['123456'], ['123456']])
  // A full code set by the page is not a code the person finished.
  await w.setProps({ modelValue: '654321' })
  await type(w, '654321')
  expect(w.emitted('complete')).toHaveLength(2)
})
