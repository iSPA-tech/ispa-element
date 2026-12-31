import { afterEach, describe, expect, it } from 'vitest'
import './dialog-polyfill.ts'
import { confirmDialog } from '../src/confirm.ts'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
  delete document.documentElement.dataset.ispaStrings
})

const dialog = () => document.querySelector<HTMLDialogElement>('dialog[role="alertdialog"]')
const part = (name: string) => dialog()!.querySelector<HTMLElement>(`[data-part="${name}"]`)!
const ok = () => part('ok') as HTMLButtonElement
const field = () => dialog()?.querySelector<HTMLInputElement>('[data-part="field"]') ?? null
const type = (value: string) => {
  field()!.value = value
  field()!.dispatchEvent(new Event('input', { bubbles: true }))
}
const enter = () => field()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))

describe('confirmDialog with confirmText', () => {
  it('has no field and OK is enabled without the option', async () => {
    await mount('')
    const answer = confirmDialog({ title: 'Sure?' })
    await flush()
    expect(field()).toBeNull()
    expect(ok().disabled).toBe(false)
    ok().click()
    await expect(answer).resolves.toBe(true)
  })

  it('asks for the text in a labelled field with the focus, and OK disabled', async () => {
    await mount('')
    void confirmDialog({ title: 'Delete site?', danger: true, confirmText: 'my-site' })
    await flush()
    const input = field()!
    expect(input.getAttribute('autocomplete')).toBe('off')
    expect(input.getAttribute('spellcheck')).toBe('false')
    const label = dialog()!.querySelector<HTMLLabelElement>(`label[for="${input.id}"]`)!
    expect(label.textContent).toBe('Type my-site to confirm')
    expect(label.querySelector('strong')!.textContent).toBe('my-site')
    expect(document.activeElement).toBe(input)
    expect(ok().disabled).toBe(true)
  })

  it('takes a number from the data of the page as the text to type', async () => {
    await mount('')
    void confirmDialog({ title: 'Delete order?', confirmText: 1042 as unknown as string })
    await flush()
    expect(dialog()!.querySelector('label strong')!.textContent).toBe('1042')
  })

  it('enables OK only when the trimmed text matches exactly, and OK then resolves true', async () => {
    await mount('')
    const answer = confirmDialog({ title: 'Delete site?', confirmText: ' my-site ' })
    await flush()
    for (const wrong of ['my-sit', 'my-site2', 'My-Site', 'my site', '']) {
      type(wrong)
      expect(ok().disabled, wrong).toBe(true)
    }
    type('  my-site  ')
    expect(ok().disabled).toBe(false)
    ok().click()
    await expect(answer).resolves.toBe(true)
    expect(dialog()).toBeNull()
  })

  it('Enter in the field does nothing until the text matches, then confirms; Cancel still answers false', async () => {
    await mount('')
    const answer = confirmDialog({ title: 'Delete site?', confirmText: 'my-site' })
    await flush()
    type('my-')
    enter()
    await flush()
    expect(dialog()).not.toBeNull()
    type('my-site')
    enter()
    await expect(answer).resolves.toBe(true)

    const second = confirmDialog({ title: 'Again?', confirmText: 'x' })
    await flush()
    part('cancel').click()
    await expect(second).resolves.toBe(false)
  })

  it('does not ask for an empty text, and the label follows the page strings', async () => {
    await mount('')
    void confirmDialog({ confirmText: '  ' })
    await flush()
    expect(field()).toBeNull()
    part('cancel').click()
    await flush()

    document.documentElement.dataset.ispaStrings = JSON.stringify({ 'confirm.type-to-confirm': 'Gõ {text} để xác nhận' })
    void confirmDialog({ confirmText: 'my-site' })
    await flush()
    expect(dialog()!.querySelector('label')!.textContent).toBe('Gõ my-site để xác nhận')
  })
})
