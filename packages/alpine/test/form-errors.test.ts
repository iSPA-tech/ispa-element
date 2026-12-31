import { afterEach, describe, expect, it } from 'vitest'
import { showFormErrors } from '../src/form-errors.ts'
import { flush, mount } from './alpine.ts'

afterEach(() => void (document.body.innerHTML = ''))

const item = (field: string, control: string, extra = '') =>
  `<div data-field="${field}"><div data-part="control"><div data-part="control-input">${control}</div>${extra}</div></div>`
const text = (name: string, value = '', attrs = '') => `<span data-focus-ring><input name="${name}" value="${value}" ${attrs} /></span>`
const FORM = `<form x-data>
  ${item('name', text('name', 'Ann', 'aria-describedby="hint"'), '<div data-part="help" id="old">Full name</div>')}
  ${item('address.city', text('address[city]', 'Hue'))}
  ${item('rows.0.price', text('rows[0][price]', '1'))}${item('rows.1.price', text('rows[1][price]', '2'))}
  ${item('tags', '<div role="group"><input type="checkbox" name="tags[]" value="a" checked /><input type="checkbox" name="tags[]" value="b" /></div>')}
  ${item('size', '<div role="radiogroup"><input type="radio" name="size" value="s" /><input type="radio" name="size" value="l" /></div>')}
  <button x-on:click="$el.result = $ispaErrors({ name: 'From the magic' })" type="button">Go</button>
</form>`
const start = async () => {
  const form = (await mount(FORM)).querySelector('form')!
  return { form, field: (name: string) => form.elements.namedItem(name) as HTMLInputElement, alerts: () => [...form.querySelectorAll('[role=alert]')].map((el) => `${el.closest<HTMLElement>('[data-field]')!.dataset.field}: ${el.textContent}`) }
}

describe('showFormErrors', () => {
  it('puts each message at its field, tells what has no field, and focuses the first one in the order of the page', async () => {
    const { form, field, alerts } = await start()
    const { unknown, stale } = showFormErrors(form, { 'rows.1.price': ['Too low.', 'Not a number.'], 'address.city': 'Unknown <b>city</b>', 'tags.0': ['Gone.'], size: ['Choose.'], stock: ['None left.'] })
    expect([unknown, stale]).toEqual([{ stock: ['None left.'] }, {}])
    expect(alerts()).toEqual(['address.city: Unknown <b>city</b>', 'rows.1.price: Too low. Not a number.', 'tags: Gone.', 'size: Choose.'])
    expect(document.activeElement).toBe(field('address[city]'))
    expect(field('address[city]').getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(field('address[city]').getAttribute('aria-describedby')!)!.textContent).toBe('Unknown <b>city</b>')
    expect([form.querySelector('[role=group]')!.hasAttribute('aria-invalid'), form.querySelector('[role=radiogroup]')!.getAttribute('aria-invalid')]).toEqual([false, 'true'])
    expect(form.querySelector('[role=group]')!.hasAttribute('aria-describedby')).toBe(true)
  })

  it('shows the errors of a form that is still disabled for the request', async () => {
    const { form, alerts } = await start()
    const sent = new FormData(form)
    for (const control of form.querySelectorAll('input')) control.disabled = true
    expect(showFormErrors(form, { name: ['Taken'] }, sent).stale).toEqual({})
    expect(alerts()).toEqual(['name: Taken'])
  })

  it('takes a message away when its field changes, all with the next answer or a reset, and leaves the markup as it was', async () => {
    const { form, field, alerts } = await start()
    const before = form.innerHTML
    showFormErrors(form, { name: 'Taken', size: 'Choose' })
    expect([field('name').getAttribute('aria-describedby')!.split(' ')[0], document.getElementById('old')!.hidden]).toEqual(['hint', true])
    field('address[city]').dispatchEvent(new Event('input', { bubbles: true }))
    expect(alerts()).toHaveLength(2)
    field('name').dispatchEvent(new Event('input', { bubbles: true }))
    expect(alerts()).toEqual(['size: Choose'])
    showFormErrors(form, { name: 'Taken' })
    expect(alerts()).toEqual(['name: Taken'])
    form.reset()
    await flush()
    expect(alerts()).toEqual([])
    showFormErrors(form, { name: 'Taken' })
    showFormErrors(form, {})
    expect(form.innerHTML.replace(/ (class|style)=""/g, '')).toBe(before.replace(/ (class|style)=""/g, ''))
  })

  it('drops an answer about a value that is gone, and one for a form that is gone', async () => {
    const { form, field, alerts } = await start()
    const sent = new FormData(form)
    field('name').value = 'Bob'
    field('tags[]')
    form.querySelector<HTMLInputElement>('[value=b]')!.checked = true
    expect(showFormErrors(form, { name: 'Taken', 'tags.0': 'Gone', 'address.city': 'Unknown' }, sent).stale).toEqual({ name: ['Taken'], 'tags.0': ['Gone'] })
    expect(alerts()).toEqual(['address.city: Unknown'])
    form.remove()
    expect(showFormErrors(form, { name: 'Taken' }, sent)).toEqual({ unknown: {}, stale: { name: ['Taken'] } })
  })

  it('finds a row that was added, keeps two forms apart, and is a magic', async () => {
    const one = await start()
    const two = await start()
    one.form.insertAdjacentHTML('beforeend', item('rows.2.price', text('rows[2][price]', '3')))
    showFormErrors(one.form, { 'rows.2.price': 'Too low' })
    two.form.querySelector<HTMLElement>('button')!.click()
    await flush()
    expect([one.alerts(), two.alerts()]).toEqual([['rows.2.price: Too low'], ['name: From the magic']])
  })
})
