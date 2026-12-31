import { afterEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'

const item = (control: string, hint = '') => `<div class="ispa-form-item">${control}<div class="ispa-form-item__help ispa-form-item__help--default">${hint}</div></div>`
const make = (...items: string[]) => {
  document.body.innerHTML = `<ispa-form><form>${items.join('')}<button>Send</button></form></ispa-form>`
  const form = document.querySelector('form')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement
  return { form, field, help: () => [...form.querySelectorAll('.ispa-form-item__help')].map((help) => help.innerHTML) }
}
const type = (input: HTMLInputElement, value: string) => {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
afterEach(() => void (document.body.innerHTML = ''))

describe('<ispa-form>', () => {
  it('says what is wrong under each field, and gives the focus to the first', () => {
    const { form, field, help } = make(item('<input name="a" required data-value-missing="Enter your name">', '<b>Hint</b>'), item('<input name="b" required data-message="Fill this in">'))
    form.checkValidity()
    expect(help()).toEqual(['Enter your name', 'Fill this in'])
    expect(field('a').getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(field('a'))
    const described = document.getElementById(field('a').getAttribute('aria-describedby')!)
    expect(described?.className).toBe('ispa-form-item__help ispa-form-item__help--error')
  })

  it('takes the message away when the field is right, and puts the hint back', () => {
    const { form, field, help } = make(item('<input name="a" type="email" required data-value-missing="Missing" data-type-mismatch="Not an email">', '<b>Hint</b>'))
    form.checkValidity()
    type(field('a'), 'lan')
    expect(help()).toEqual(['Not an email'])
    type(field('a'), 'lan@example.com')
    expect(help()).toEqual(['<b>Hint</b>'])
    expect(field('a').hasAttribute('aria-invalid')).toBe(false)
  })

  it('shows what the page set with setCustomValidity in place of data-message', () => {
    const { form, field, help } = make(item('<input name="a" required data-message="Fill this in">'))
    field('a').value = 'lan'
    field('a').setCustomValidity('This name is taken')
    form.checkValidity()
    expect(help()).toEqual(['This name is taken'])
  })

  it('leaves a field alone while the person writes in it for the first time', () => {
    const { field, help } = make(item('<input name="a" type="email">', 'Hint'))
    type(field('a'), 'lan')
    expect(help()).toEqual(['Hint'])
  })

  it('treats radios with one name as one field', () => {
    const { form, help } = make(item('<input type="radio" name="r" value="1" required data-message="Choose"><input type="radio" name="r" value="2" required data-message="Choose">'))
    const marked = () => form.querySelectorAll('[aria-invalid="true"]').length
    form.checkValidity()
    expect(marked()).toBe(2)
    form.querySelectorAll('input')[1]!.click()
    expect(marked()).toBe(0)
    expect(help()).toEqual([''])
  })

  it('leaves a field without a place for its message to the browser', () => {
    const { form, field } = make('<input name="a" required>')
    const heard = vi.fn((event: Event) => event.defaultPrevented)
    form.addEventListener('invalid', heard, true)
    form.checkValidity()
    expect(heard).toHaveReturnedWith(false)
    expect(field('a').hasAttribute('aria-invalid')).toBe(false)
  })

  it('is empty again after a reset', () => {
    const { form, help } = make(item('<input name="a" required data-message="Missing">', 'Hint'))
    form.checkValidity()
    form.reset()
    expect(help()).toEqual(['Hint'])
    expect(form.querySelector('[aria-invalid]')).toBeNull()
  })
})
