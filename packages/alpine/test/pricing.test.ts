import Alpine from 'alpinejs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, flush } from './alpine.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.lang = ''
  document.body.innerHTML = ''
})

// The markup the Blade component renders, reduced to the parts the behavior reads.
const markup = `
  <div x-data="ispaPricingToggle({ plans: [{ name: 'Basic', monthly: 199000, yearly: 166000 }, { name: 'Pro', monthly: 399000, yearly: 333000 }], plan: 1, cycle: 'monthly' })" x-modelable="plan">
    <div x-data="ispaSegmented({ value: 'monthly', values: ['monthly', 'yearly'] })" x-modelable="value" x-model="cycle" role="radiogroup">
      <button type="button" role="radio" aria-checked="true">Monthly</button>
      <button type="button" role="radio" aria-checked="false">Yearly</button>
    </div>
    <span data-part="note" x-bind:class="wiggle && 'animate-wiggle'" x-on:animationend="wiggle = false">2 months free</span>
    <fieldset>
      <span data-part="highlight" hidden></span>
      <label data-part="plan"><input type="radio" name="p" value="0" x-model.number="plan"><span x-data x-ispa-count.odometer="price(0)" data-format='{"style":"currency","currency":"VND","maximumFractionDigits":0}'></span><small data-part="per-year" x-show="yearly" style="display: none">per year</small></label>
      <label data-part="plan"><input type="radio" name="p" value="1" x-model.number="plan" checked><span x-data x-ispa-count.odometer="price(1)" data-format='{"style":"currency","currency":"VND","maximumFractionDigits":0}'></span><small data-part="per-year" x-show="yearly" style="display: none">per year</small></label>
    </fieldset>
    <div data-part="features">
      <ul x-show="plan === 0" x-bind:data-moved="moved" style="display: none"><li>3 projects</li></ul>
      <ul x-show="plan === 1" x-bind:data-moved="moved"><li>Unlimited projects</li></ul>
    </div>
    <button type="button" data-testid="start" x-text="'Start with ' + selected.name"></button>
  </div>`

const columns = (el: Element) => Array.from(el.querySelectorAll<HTMLElement>('[data-part="digit-column"]'))
const digits = (el: Element) => columns(el).map((c) => (c.firstElementChild as HTMLElement).style.getPropertyValue('--d')).join('')

describe('ispaPricingToggle', () => {
  it('odometer rolls only changed digits', async () => {
    document.documentElement.lang = 'vi'
    const host = await mount(markup)
    const root = host.firstElementChild as HTMLElement
    const pro = root.querySelectorAll('[data-part="plan"]')[1]!
    const before = columns(pro)
    expect(digits(pro)).toBe('399000')

    root.querySelectorAll<HTMLElement>('[role="radio"]')[1]!.click()
    await flush()
    expect((Alpine.$data(root) as { cycle: string }).cycle).toBe('yearly')
    // 399.000 -> 333.000: the same six columns stay in place, and only the two nines get a new digit to roll to.
    const after = columns(pro)
    expect(after).toEqual(before)
    expect(digits(pro)).toBe('333000')
    expect(pro.querySelector('[data-part="final-text"]')!.textContent!.replace(/ /g, ' ')).toBe('333.000 ₫')
    expect(pro.querySelector<HTMLElement>('[data-part="per-year"]')!.style.display).toBe('')
  })

  it('chooses a plan: lists, highlight, text and the change event follow', async () => {
    const host = await mount(markup)
    const root = host.firstElementChild as HTMLElement
    const changes: unknown[] = []
    root.addEventListener('change', (e) => (e as CustomEvent).detail && changes.push((e as CustomEvent).detail))
    const lists = () => Array.from(root.querySelectorAll<HTMLElement>('[data-part="features"] ul')).map((ul) => `${ul.style.display}|${ul.getAttribute('data-moved')}`)
    // Nothing enters when the page loads.
    expect(lists()).toEqual(['none|null', '|null'])
    expect(root.querySelector<HTMLElement>('[data-part="highlight"]')!.hidden).toBe(false)
    expect(root.querySelector('[data-testid="start"]')!.textContent).toBe('Start with Pro')

    const basic = root.querySelector<HTMLInputElement>('input[value="0"]')!
    basic.checked = true
    basic.dispatchEvent(new Event('change', { bubbles: true }))
    await flush()
    expect(lists()).toEqual(['|true', 'none|true'])
    expect(root.querySelector('[data-testid="start"]')!.textContent).toBe('Start with Basic')
    expect(changes).toEqual([{ plan: 0, cycle: 'monthly' }])
  })

  it('wiggles the note when yearly billing is chosen', async () => {
    const host = await mount(markup)
    const root = host.firstElementChild as HTMLElement
    const note = root.querySelector('[data-part="note"]')!
    root.querySelectorAll<HTMLElement>('[role="radio"]')[1]!.click()
    await flush()
    expect(note.classList.contains('animate-wiggle')).toBe(true)
    note.dispatchEvent(new Event('animationend'))
    await flush()
    expect(note.classList.contains('animate-wiggle')).toBe(false)
  })

  it('destroy disconnects its observer', async () => {
    const disconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect = disconnect
      },
    )
    const host = await mount(markup)
    host.remove()
    await flush()
    // The toggle and the billing switch inside it each had one observer.
    expect(disconnect).toHaveBeenCalledTimes(2)
  })
})
