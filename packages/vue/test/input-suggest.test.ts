import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { IInput, IspaElement } from '../src/index.ts'
import { CONTROL_HEIGHT } from '../src/control-size.ts'
import { expectContract } from './contract.ts'

const wrappers: Array<{ unmount(): void }> = []
function mountInput(props: Record<string, unknown> = {}, plugin: Record<string, unknown> = {}) {
  const w = mount(IInput, { props: { type: 'email', ...props }, attachTo: document.body, global: { plugins: [[IspaElement, plugin]] } })
  wrappers.push(w)
  return w
}
afterEach(() => {
  for (const w of wrappers.splice(0)) w.unmount()
  document.body.innerHTML = ''
})

const type = async (w: ReturnType<typeof mountInput>, value: string) => {
  await w.get('input').setValue(value)
}
const blur = async (w: ReturnType<typeof mountInput>) => {
  await w.get('input').trigger('blur')
}
const suggestion = (w: ReturnType<typeof mountInput>) => w.find('[data-part="suggestion-text"]')

describe('IInput suggest', () => {
  it('is off by default: nothing is rendered and the row keeps its height class', async () => {
    const w = mountInput()
    await type(w, 'name@gmial.com')
    await blur(w)
    expect(w.find('[data-part="suggestion"]').exists()).toBe(false)
    expect(w.classes()).toContain(CONTROL_HEIGHT.base)
    expect(w.classes()).not.toContain('flex-wrap')
    expectContract(IInput, 'input')
  })

  it('has a live region before any suggestion, only for an email field', async () => {
    const w = mountInput({ suggest: true })
    const region = w.get('[data-part="suggestion"]')
    expect(region.attributes('aria-live')).toBe('polite')
    expect(region.text()).toBe('')
    expect(mountInput({ suggest: true, type: 'text' }).find('[data-part="suggestion"]').exists()).toBe(false)
  })

  it('suggests the nearest domain on blur, as a sentence with a button', async () => {
    const w = mountInput({ suggest: true })
    await type(w, 'name@gmial.com')
    expect(suggestion(w).exists()).toBe(false)
    await blur(w)
    expect(suggestion(w).text()).toBe('Did you mean name@gmail.com?')
    const apply = suggestion(w).get('button')
    expect(apply.attributes('type')).toBe('button')
    expect(apply.text()).toBe('name@gmail.com')
    expect(w.get('input').element.value).toBe('name@gmial.com')
  })

  it('suggests nothing for a correct address, an unknown domain, an empty value or a value without an @', async () => {
    const w = mountInput({ suggest: true })
    for (const value of ['name@gmail.com', 'name@company.vn', '', 'name']) {
      await type(w, value)
      await blur(w)
      expect(suggestion(w).exists(), value).toBe(false)
    }
  })

  it('the button puts the address in the field, emits the new value, clears the line and keeps the focus in the field', async () => {
    const value = ref('name@gmial.com')
    const w = mount({ components: { IInput }, setup: () => ({ value }), template: '<IInput v-model="value" type="email" suggest />' }, { attachTo: document.body, global: { plugins: [IspaElement] } })
    wrappers.push(w)
    await w.get('input').trigger('blur')
    await w.get('[data-part="apply"]').trigger('click')
    await nextTick()
    expect(value.value).toBe('name@gmail.com')
    expect(w.get<HTMLInputElement>('input').element.value).toBe('name@gmail.com')
    expect(w.find('[data-part="suggestion-text"]').exists()).toBe(false)
    expect(document.activeElement).toBe(w.get('input').element)
  })

  it('typing again clears a suggestion that was made for the old text', async () => {
    const w = mountInput({ suggest: true })
    await type(w, 'name@gmial.com')
    await blur(w)
    expect(suggestion(w).exists()).toBe(true)
    await type(w, 'name@gmial.co')
    expect(suggestion(w).exists()).toBe(false)
  })

  it('never sets an error, never blocks submit, and still emits blur', async () => {
    const onBlur = vi.fn()
    const w = mount({ components: { IInput }, setup: () => ({ onBlur }), template: '<form><IInput type="email" suggest name="e" model-value="name@gmial.com" @blur="onBlur" /><button>Send</button></form>' }, { attachTo: document.body, global: { plugins: [IspaElement] } })
    wrappers.push(w)
    await w.get('input').trigger('blur')
    expect(onBlur).toHaveBeenCalledOnce()
    expect(w.get('input').attributes('aria-invalid')).toBeUndefined()
    const submit = vi.fn((e: Event) => e.preventDefault())
    w.get('form').element.addEventListener('submit', submit)
    ;(w.get('form').element as HTMLFormElement).requestSubmit()
    expect(submit).toHaveBeenCalledOnce()
    // The suggestion left the typed address alone and the field is valid.
    expect(w.get<HTMLInputElement>('input').element.value).toBe('name@gmial.com')
    expect(w.get<HTMLInputElement>('input').element.checkValidity()).toBe(true)
  })

  it('suggestDomains replaces the built-in list', async () => {
    const w = mountInput({ suggest: true, suggestDomains: ['company.vn'] })
    await type(w, 'name@gmial.com')
    await blur(w)
    expect(suggestion(w).exists()).toBe(false)
    await type(w, 'name@compny.vn')
    await blur(w)
    expect(suggestion(w).text()).toBe('Did you mean name@company.vn?')
  })

  it('takes the sentence from t, with {email} where the button goes', async () => {
    const t = (key: string, fallback: string) => (key === 'ispa.input.email-suggest' ? 'Ý bạn là {email}?' : fallback)
    const w = mountInput({ suggest: true }, { t })
    await type(w, 'a@gmial.com')
    await blur(w)
    expect(suggestion(w).text()).toBe('Ý bạn là a@gmail.com?')
  })

  it('keeps the height of the size on every part of the row, and puts the line below it', () => {
    for (const [size, h] of [['xs', 'h-6'], ['sm', 'h-7'], ['base', 'h-8'], ['md', 'h-9'], ['lg', 'h-10']]) {
      const w = mountInput({ suggest: true, size })
      expect(w.classes(), size).toContain('flex-wrap')
      expect(w.classes(), size).toContain(`[&>:not([data-part=suggestion])]:${h}`)
      expect(w.classes(), size).not.toContain(h)
      expect(w.get('[data-part="suggestion"]').classes()).toContain('basis-full')
    }
  })
})
