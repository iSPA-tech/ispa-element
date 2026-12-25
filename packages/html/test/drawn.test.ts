import { afterEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'
import type { IspaSlider } from '../src/slider.ts'

const clamp = vi.hoisted(() => ({ tell: (_cut: boolean) => {}, check: () => {}, stop: () => {} }))
vi.mock('@ispa-tech/element-core', async (original) => ({
  ...(await original<typeof import('@ispa-tech/element-core')>()),
  watchClamp: (_el: Element, tell: (cut: boolean) => void) => Object.assign(clamp, { tell }),
  observeIndicator: (_row: Element, _active: () => Element | null, place: () => void) => (place(), () => {}),
}))
afterEach(() => void (document.body.innerHTML = ''))

describe('<ispa-slider>', () => {
  const make = (attributes: string) => {
    document.body.innerHTML = `<form><ispa-slider><input type="range" ${attributes}></ispa-slider></form>`
    const el = document.querySelector<IspaSlider>('ispa-slider')!
    return { el, input: el.querySelector('input')!, at: () => el.style.getPropertyValue('--slider-pos') }
  }

  it('draws the value of the native range, and follows it', async () => {
    const { el, input, at } = make('min="10" max="20" value="15"')
    expect(at()).toBe('50%')
    input.value = '20'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(at()).toBe('100%')
    expect(el.querySelector('.ispa-slider__tooltip')?.textContent).toBe('20')
    document.querySelector('form')!.reset()
    await new Promise((done) => setTimeout(done))
    expect(at()).toBe('50%')
    input.value = '12'
    el.refresh()
    expect(at()).toBe('20%')
    expect(el.querySelectorAll('.ispa-slider__handle')).toHaveLength(1)
  })

  it('leaves the page as it was when it goes', () => {
    const { el } = make('value="15"')
    el.remove()
    expect(el.outerHTML).toBe('<ispa-slider class="" style=""><input type="range" value="15" class=""></ispa-slider>')
  })
})

describe('<ispa-segmented>', () => {
  it('has an indicator only while something is chosen', () => {
    document.body.innerHTML = '<ispa-segmented class="ispa-segmented"><label><input type="radio" name="p">A</label><label><input type="radio" name="p">B</label></ispa-segmented>'
    const mark = document.querySelector<HTMLElement>('.ispa-segmented__indicator')!
    expect(mark.hidden).toBe(true)
    document.querySelector('input')!.click()
    expect(mark.hidden).toBe(false)
  })
})

describe('<ispa-read-more>', () => {
  it('has a button only when the text is cut, and keeps it while the text is open', () => {
    document.body.innerHTML =
      '<ispa-read-more less-label="Less"><div class="ispa-read-more__body ispa-read-more__body--collapsed">Text</div><button class="ispa-read-more__toggle" hidden>More</button></ispa-read-more>'
    const button = document.querySelector('button')!
    const body = document.querySelector('div')!
    clamp.tell(true)
    expect(button.hidden).toBe(false)
    button.click()
    clamp.tell(false)
    expect([button.textContent, button.getAttribute('aria-expanded'), button.hidden]).toEqual(['Less', 'true', false])
    expect(body.className).toBe('ispa-read-more__body ispa-read-more__body--expanded')
    button.click()
    expect([button.textContent, button.getAttribute('aria-expanded')]).toEqual(['More', 'false'])
    expect(document.getElementById(button.getAttribute('aria-controls')!)).toBe(body)
  })
})
