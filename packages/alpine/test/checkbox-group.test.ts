import { afterEach, describe, expect, it } from 'vitest'
import { flush, mount } from './alpine.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

const html = (max: number, extra = '') => `
<div role="group" x-data="ispaCheckboxGroup({ max: ${max}, text: 'You can choose up to ${max}' })">
  <input type="checkbox" value="a" checked />
  <input type="checkbox" value="b" />
  <input type="checkbox" value="c" />
  <input type="checkbox" value="d" disabled ${extra} />
  <p aria-live="polite" x-text="message"></p>
</div>`

const boxes = (host: HTMLElement) => Array.from(host.querySelectorAll<HTMLInputElement>('input'))
const live = (host: HTMLElement) => host.querySelector('p')!.textContent

describe('ispaCheckboxGroup', () => {
  it('locks the unchecked boxes at the limit and explains it', async () => {
    const host = await mount(html(2))
    expect(boxes(host).map((box) => box.disabled)).toEqual([false, false, false, true])
    expect(live(host)).toBe('')
    boxes(host)[1]!.click()
    await flush()
    expect(boxes(host).map((box) => box.disabled)).toEqual([false, false, true, true])
    expect(live(host)).toBe('You can choose up to 2')
  })

  it('frees only the boxes it locked, and clears the text', async () => {
    const host = await mount(html(2))
    boxes(host)[1]!.click()
    await flush()
    boxes(host)[0]!.click()
    await flush()
    // The box the page disabled itself stays disabled.
    expect(boxes(host).map((box) => box.disabled)).toEqual([false, false, false, true])
    expect(live(host)).toBe('')
  })

  it('locks at once when the list is already full at the start', async () => {
    const host = await mount(html(1))
    expect(boxes(host).map((box) => box.disabled)).toEqual([false, true, true, true])
    expect(live(host)).toBe('You can choose up to 1')
  })

  it('does nothing without a limit', async () => {
    const host = await mount(html(0))
    expect(boxes(host).map((box) => box.disabled)).toEqual([false, false, false, true])
    expect(live(host)).toBe('')
  })
})
