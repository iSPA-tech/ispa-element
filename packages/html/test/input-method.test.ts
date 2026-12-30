import { afterEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'

// Synthetic events. That a browser sends them so is in packages/gate/src/input-method.spec.ts.

vi.mock('@ispa-tech/element-core', async (original) => ({ ...(await original<typeof import('@ispa-tech/element-core')>()), anchorTo: () => () => {} }))
Element.prototype.scrollIntoView = () => {}
afterEach(() => void (document.body.innerHTML = ''))

const IME = [['composing', { isComposing: true, keyCode: 229 }], ['Safari, after compositionend', { isComposing: false, keyCode: 229 }]] as const
const put = (el: HTMLInputElement, text: string) => {
  el.value = text
  el.dispatchEvent(new InputEvent('input', { bubbles: true }))
}

describe.each(IME)('a key of an input method (%s)', (_name, init) => {
  const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))

  it('chooses no option and leaves the list open', () => {
    document.body.innerHTML = '<ispa-select class="ispa-select" searchable><span class="ispa-select__field"><select><option value=""></option><option value="v">Nguyễn Minh Vương</option></select><span class="ispa-select__suffix"></span></span></ispa-select>'
    const input = document.querySelector('input')!
    put(input, 'nguyễn'.normalize('NFD'))
    press(input, 'Enter')
    press(input, 'Escape')
    expect(document.querySelector('select')!.value).toBe('')
    expect(input.getAttribute('aria-expanded')).toBe('true')
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(document.querySelector('select')!.value).toBe('v')
  })

  it.each(['<input type="date">', '<input type="time">', '<input type="date"><input type="date">'])('leaves the text and the panel of %s', (natives) => {
    document.body.innerHTML = `<ispa-picker class="ispa-picker"><span class="ispa-picker__field">${natives}<span class="ispa-picker__suffix"></span></span></ispa-picker>`
    const input = document.querySelector<HTMLInputElement>('[role="combobox"]')!
    input.focus()
    input.click()
    put(input, '1')
    press(input, 'Escape')
    press(input, 'Enter')
    expect([input.getAttribute('aria-expanded'), input.value]).toEqual(['true', '1'])
  })

  it('neither saves nor drops an edited text', () => {
    document.body.innerHTML = '<ispa-editable-text class="ispa-editable-text"><input class="ispa-editable-text__input" value="Thư viện" aria-label="Title"></ispa-editable-text>'
    const tag = document.querySelector<HTMLElement>('ispa-editable-text')!
    tag.querySelector('button')!.click()
    const input = tag.querySelector('input')!
    put(input, 'Thư viện Công giáo')
    press(input, 'Enter')
    press(input, 'Escape')
    expect([tag.dataset.state, input.value]).toEqual(['editing', 'Thư viện Công giáo'])
  })

  it('does not close a popover with a field in it', () => {
    document.body.innerHTML = '<ispa-popover><button>Open</button><div popover="manual"><input></div></ispa-popover>'
    const panel = document.querySelector<HTMLElement>('[popover]')!
    panel.showPopover()
    press(panel.querySelector('input')!, 'Escape')
    expect(panel.matches(':popover-open')).toBe(true)
  })
})
