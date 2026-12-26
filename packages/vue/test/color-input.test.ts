import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { IColorInput, IspaElement } from '../src/index.ts'
import { expectContract } from './contract.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const PRESETS = ['#81300e', '#1d4ed8', '#15803d', 'blue', '#FFF']
const mountIt = (props: Record<string, unknown> = {}) => mount(IColorInput, { props, attachTo: document.body, global: { plugins: [IspaElement] } })
type W = ReturnType<typeof mountIt>
const hex = (w: W) => w.get('[data-part="field"] input')
const swatch = (w: W) => w.get('[data-part="swatch"]')
const presets = (w: W) => w.findAll('[data-part="preset"]')
const type = async (w: W, text: string, key?: 'blur' | 'Enter') => {
  await hex(w).setValue(text)
  if (key === 'blur') await hex(w).trigger('blur')
  if (key === 'Enter') await hex(w).trigger('keydown', { key: 'Enter' })
}

describe('IColorInput', () => {
  it('is a native swatch, a labelled hex box and nothing else by default', () => {
    const w = mountIt({ modelValue: '#81300e', name: 'brand' })
    expect(swatch(w).attributes('type')).toBe('color')
    expect(swatch(w).attributes('aria-label')).toBe('Choose a color')
    expect((swatch(w).element as HTMLInputElement).value).toBe('#81300e')
    const box = hex(w)
    expect(box.attributes('aria-label')).toBe('Hex color code')
    expect(box.attributes('name')).toBe('brand')
    expect(box.attributes('autocomplete')).toBe('off')
    expect(box.attributes('spellcheck')).toBe('false')
    expect(box.attributes('placeholder')).toBe('#000000')
    expect((box.element as HTMLInputElement).value).toBe('#81300e')
    expect(w.find('[data-part="presets"]').exists()).toBe(false)
    expect(w.find('[data-part="contrast"]').exists()).toBe(false)
  })

  it('normalises #ABC, abc and " #AbCdEf " on blur and on Enter', async () => {
    const w = mountIt()
    await type(w, '#ABC', 'blur')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['#aabbcc'])
    expect((hex(w).element as HTMLInputElement).value).toBe('#aabbcc')
    await type(w, ' #AbCdEf ', 'Enter')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['#abcdef'])
    await type(w, 'abc', 'blur')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['#aabbcc'])
    expect(w.emitted('change')).toHaveLength(3)
  })

  it('emits nothing while typing and nothing when the text is unchanged on blur', async () => {
    const w = mountIt({ modelValue: '#aabbcc' })
    await type(w, '#aabbc')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    await type(w, '#AABBCC', 'blur')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('keeps the last valid value, marks the box invalid and shows the message', async () => {
    const w = mountIt({ modelValue: '#aabbcc' })
    await type(w, '#12', 'blur')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(hex(w).attributes('aria-invalid')).toBe('true')
    const error = w.get('[data-part="error"]')
    expect(error.text()).toBe('Enter a color like #1a2b3c')
    expect(error.attributes('hidden')).toBeUndefined()
    expect(hex(w).attributes('aria-describedby')).toContain(error.attributes('id'))
    expect((hex(w).element as HTMLInputElement).value).toBe('#12')
    // Typing again clears the message; a valid colour then goes through.
    await type(w, '#123456', 'Enter')
    expect(hex(w).attributes('aria-invalid')).toBeUndefined()
    expect(w.get('[data-part="error"]').text()).toBe('')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['#123456'])
  })

  it('an empty box clears the colour without an error', async () => {
    const w = mountIt({ modelValue: '#aabbcc' })
    await type(w, '  ', 'blur')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual([''])
    expect(hex(w).attributes('aria-invalid')).toBeUndefined()
  })

  it('the swatch reports the live colour, and change when the picker closes', async () => {
    const w = mountIt({ modelValue: '#aabbcc' })
    ;(swatch(w).element as HTMLInputElement).value = '#102030'
    await swatch(w).trigger('input')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['#102030'])
    expect((hex(w).element as HTMLInputElement).value).toBe('#102030')
    expect(w.emitted('change')).toBeUndefined()
    await swatch(w).trigger('change')
    expect(w.emitted('change')).toHaveLength(1)
  })

  it('takes black from the swatch when there was no colour, and a pasted colour with spaces', async () => {
    const w = mountIt({ modelValue: '' })
    await swatch(w).trigger('change')
    expect(w.emitted('update:modelValue')).toEqual([['#000000']])
    expect(w.emitted('change')).toEqual([['#000000']])
    // No `maxlength`: the browser would cut a pasted ' #AbCdEf ' before it is read.
    expect(hex(w).attributes('maxlength')).toBeUndefined()
  })

  it('follows v-model from outside', async () => {
    const w = mountIt({ modelValue: '#aabbcc' })
    await w.setProps({ modelValue: '#ff0000' })
    expect((hex(w).element as HTMLInputElement).value).toBe('#ff0000')
    expect((swatch(w).element as HTMLInputElement).value).toBe('#ff0000')
  })

  it('presets are a radio group of the valid colours; the picked one has aria-checked and a check mark', async () => {
    const w = mountIt({ presets: PRESETS, modelValue: '#1d4ed8' })
    const group = w.get('[data-part="presets"]')
    expect(group.attributes('role')).toBe('radiogroup')
    expect(group.attributes('aria-label')).toBe('Preset colors')
    expect(presets(w).map((p) => p.attributes('aria-label'))).toEqual(['#81300e', '#1d4ed8', '#15803d', '#ffffff'])
    expect(presets(w).every((p) => p.attributes('role') === 'radio')).toBe(true)
    expect(presets(w).map((p) => p.attributes('aria-checked'))).toEqual(['false', 'true', 'false', 'false'])
    expect(presets(w)[1]!.find('svg').exists()).toBe(true)
    // One tab stop: the checked preset.
    expect(presets(w).map((p) => p.attributes('tabindex'))).toEqual(['-1', '0', '-1', '-1'])
    await presets(w)[2]!.trigger('click')
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['#15803d'])
    expect(w.emitted('change')).toHaveLength(1)
    expect(presets(w).map((p) => p.attributes('aria-checked'))).toEqual(['false', 'false', 'true', 'false'])
    expect((hex(w).element as HTMLInputElement).value).toBe('#15803d')
  })

  it('with nothing picked the first preset is the tab stop; the arrows choose the next and wrap', async () => {
    const w = mountIt({ presets: ['#111111', '#222222', '#333333'] })
    expect(presets(w).map((p) => p.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
    await presets(w)[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['#222222'])
    await presets(w)[1]!.trigger('keydown', { key: 'ArrowLeft' })
    await presets(w)[0]!.trigger('keydown', { key: 'ArrowLeft' })
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['#333333'])
    await presets(w)[2]!.trigger('keydown', { key: 'Home' })
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['#111111'])
    await presets(w)[0]!.trigger('keydown', { key: 'End' })
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual(['#333333'])
  })

  it('shows the contrast with the text and an icon, in a polite live region', async () => {
    const w = mountIt({ modelValue: '#81300e', contrastWith: '#ffffff' })
    const line = w.get('[data-part="contrast"]')
    expect(line.attributes('aria-live')).toBe('polite')
    expect(line.text()).toBe('Contrast 8.88:1 · Passes AA')
    expect(line.attributes('data-pass')).toBe('true')
    expect(line.find('svg').exists()).toBe(true)
    expect(hex(w).attributes('aria-describedby')).toContain(line.attributes('id'))
    await w.setProps({ modelValue: '#9ca3af' })
    expect(w.get('[data-part="contrast"]').text()).toBe('Contrast 2.53:1 · Fails AA')
    expect(w.get('[data-part="contrast"]').attributes('data-pass')).toBe('false')
  })

  it('the contrast line stays (empty) with no value, and is absent without a valid background', async () => {
    expect(mountIt({ contrastWith: '#fff' }).get('[data-part="contrast"]').text()).toBe('')
    expect(mountIt({ modelValue: '#000000', contrastWith: 'blue' }).find('[data-part="contrast"]').exists()).toBe(false)
  })

  it('disabled locks every control', () => {
    const w = mountIt({ presets: ['#111111'], modelValue: '#111111', disabled: true })
    expect(swatch(w).attributes('disabled')).toBeDefined()
    expect(hex(w).attributes('disabled')).toBeDefined()
    expect(presets(w)[0]!.attributes('disabled')).toBeDefined()
  })

  it('status error draws the danger ring; size sets the height', () => {
    const w = mountIt({ status: 'error', size: 'md' })
    expect(w.get('[data-part="field"]').classes()).toContain('inset-ring-danger')
    expect(w.get('[data-part="field"]').classes().join(' ')).not.toContain('inset-ring-border-strong')
    expect(w.get('[data-part="field"]').classes()).toContain('h-(--control-h-md)')
    expect(w.get('[data-part="swatch"]').classes()).toContain('size-9')
    expect(mountIt({ size: 'sm' }).get('[data-part="field"]').classes()).toContain('h-(--control-h-sm)')
    expect(mountIt({ size: 'xl' }).get('[data-part="field"]').classes()).toContain('h-(--control-h)')
  })

  it('has all five control sizes on the box and the swatch', () => {
    for (const [size, height, swatch] of [['xs', 'h-(--control-h-xs)', 'size-6'], ['base', 'h-(--control-h)', 'size-8'], ['lg', 'h-(--control-h-lg)', 'size-10']] as const) {
      const w = mountIt({ size })
      expect(w.get('[data-part="field"]').classes()).toContain(height)
      expect(w.get('[data-part="swatch"]').classes()).toContain(swatch)
    }
  })

  it('matches its contract', () => expectContract(IColorInput, 'color-input'))
})
