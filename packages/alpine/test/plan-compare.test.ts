import { afterEach, describe, expect, it, vi } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = (config = '{ differencesOnly: false, seats: 4 }') => `
<div x-data="ispaPlanCompare(${config})" data-locale="en-US" data-currency="USD">
  <input type="checkbox" data-part="toggle" x-on:change="setDifferences($event.target.checked)">
  <input type="number" data-part="seats" value="4" x-on:input="setSeats($event.target.value)">
  <table><tbody>
    <tr data-part="group"><th scope="rowgroup">Basics</th></tr>
    <tr data-part="row" data-same="false" data-id="projects"><th scope="row">Projects</th></tr>
    <tr data-part="row" data-same="true" data-id="support"><th scope="row">Support</th></tr>
    <tr data-part="group"><th scope="rowgroup">Security</th></tr>
    <tr data-part="row" data-same="true" data-id="sso"><th scope="row">SSO</th></tr>
  </tbody>
  <tfoot><tr>
    <td data-part="total" data-price="0" data-seat-price="">$0</td>
    <td data-part="total" data-price="29" data-seat-price="5">$49</td>
    <td data-part="total" data-price="" data-seat-price="" data-label="Contact us">Contact us</td>
  </tr></tfoot></table>
</div>`
const hidden = () => [...document.querySelectorAll<HTMLElement>('tr')].filter((r) => r.hidden).map((r) => r.textContent!.trim())
const totals = () => [...document.querySelectorAll('[data-part="total"]')].map((t) => t.textContent)

describe('ispaPlanCompare', () => {
  it('differences only hides rows with equal values and groups left empty', async () => {
    await mount(html())
    const toggle = document.querySelector<HTMLInputElement>('[data-part="toggle"]')!
    toggle.checked = true
    toggle.dispatchEvent(new Event('change', { bubbles: true }))
    await flush()
    expect(hidden()).toEqual(['Support', 'Security', 'SSO'])
    toggle.checked = false
    toggle.dispatchEvent(new Event('change', { bubbles: true }))
    await flush()
    expect(hidden()).toEqual([])
  })

  it('starts with differences only when asked', async () => {
    await mount(html('{ differencesOnly: true, seats: 4 }'))
    expect(hidden()).toEqual(['Support', 'Security', 'SSO'])
  })

  it('seats recompute the totals; below 1 becomes 1; junk is ignored', async () => {
    await mount(html())
    const seats = document.querySelector<HTMLInputElement>('[data-part="seats"]')!
    seats.value = '10'
    seats.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(totals()).toEqual(['$0', '$79', 'Contact us'])
    seats.value = '0'
    seats.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(totals()).toEqual(['$0', '$34', 'Contact us'])
    seats.value = ''
    seats.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(totals()).toEqual(['$0', '$34', 'Contact us'])
  })

  it('raises ispa-plan-compare when something changes', async () => {
    const host = await mount(html())
    const seen = vi.fn()
    host.firstElementChild!.addEventListener('ispa-plan-compare', (e) => seen((e as CustomEvent).detail))
    const seats = document.querySelector<HTMLInputElement>('[data-part="seats"]')!
    seats.value = '3'
    seats.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(seen).toHaveBeenCalledWith({ differencesOnly: false, seats: 3 })
  })

  it('a row with no group does not keep the heading above it', async () => {
    await mount(html('{ differencesOnly: true, seats: 4 }').replace('</tbody>', '<tr data-part="row" data-same="false" data-ungrouped="true"><th scope="row">Price list</th></tr></tbody>'))
    expect(hidden()).toEqual(['Support', 'Security', 'SSO'])
  })

  it('writes both decimals of a total that is not whole', async () => {
    await mount(html().replace('data-seat-price="5"', 'data-seat-price="0.5"'))
    const seats = document.querySelector<HTMLInputElement>('[data-part="seats"]')!
    seats.value = '3'
    seats.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(totals()[1]).toBe('$30.50')
  })
})
