import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '../src/index.ts'

vi.mock('@ispa-tech/element-core', async (original) => ({ ...(await original<typeof import('@ispa-tech/element-core')>()), saveTextFile: vi.fn() }))

const make = <T extends HTMLElement>(markup: string) => {
  document.body.innerHTML = markup
  return document.body.firstElementChild as T
}
const button = (name: string) => [...document.querySelectorAll('button')].find((el) => (el.getAttribute('aria-label') ?? el.textContent) === name)!
afterEach(() => {
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('lang')
  vi.useRealTimers()
})

describe('ispa-qr-code', () => {
  const LINK = '<a href="https://element.ispa.tech">element.ispa.tech</a>'

  it('draws the code in the place of the link, and gives the link back', () => {
    const el = make(`<ispa-qr-code value="https://element.ispa.tech" label="Docs" size="200">${LINK}</ispa-qr-code>`)
    const svg = el.querySelector('svg')!
    expect([svg.getAttribute('role'), svg.getAttribute('aria-label')]).toEqual(['img', 'Docs'])
    expect(svg.querySelector('path')!.getAttribute('d')).toMatch(/^M\d+ \d+h/)
    expect((svg.parentElement as HTMLElement).style.width).toBe('200px')
    expect(el.querySelector('a')).toBeNull()
    el.remove()
    expect(el.innerHTML).toBe(LINK)
  })

  it('draws again when the page changes the value', () => {
    const el = make('<ispa-qr-code value="a">a</ispa-qr-code>')
    const before = el.querySelector('path')!.getAttribute('d')
    el.setAttribute('value', 'b')
    expect(el.querySelector('path')!.getAttribute('d')).not.toBe(before)
    expect(el.querySelectorAll('svg')).toHaveLength(1)
  })

  it('says so when the text is too long, and saves the code as a file', async () => {
    const el = make(`<ispa-qr-code value="${'a'.repeat(4000)}" download></ispa-qr-code>`)
    expect(el.textContent).toBe('This text is too long for a QR code')
    el.setAttribute('value', 'short')
    button('Download').click()
    const { saveTextFile } = await import('@ispa-tech/element-core')
    expect(saveTextFile).toHaveBeenCalledWith(expect.stringMatching(/^<svg|^<\?xml/), 'qr-code.svg')
  })
})

describe('ispa-count', () => {
  it('writes the number in the language of the page, and the final number while it moves', () => {
    const el = make<HTMLElement>('<ispa-count value="1280">1280</ispa-count>')
    expect(el.textContent).toBe('1,280')
    document.documentElement.lang = 'de'
    expect(make('<ispa-count value="1280.5" format=\'{"minimumFractionDigits": 2}\'>x</ispa-count>').textContent).toBe('1.280,50')
  })

  it('shows what the page wrote while there is no value', () => {
    const el = make('<ispa-count>No data</ispa-count>')
    expect(el.textContent).toBe('No data')
    el.setAttribute('value', '5')
    expect(el.textContent).toContain('5')
  })

  it('slides digit by digit, and a screen reader hears the whole number', () => {
    const el = make('<ispa-count value="98" mode="odometer">98</ispa-count>')
    const strips = () => [...el.querySelectorAll<HTMLElement>('.ispa-count__strip')].map((strip) => strip.style.getPropertyValue('--d'))
    expect(strips()).toEqual(['9', '8'])
    const units = el.querySelectorAll('.ispa-count__strip')[1]
    el.setAttribute('value', '1002')
    expect(strips()).toEqual(['1', '0', '0', '2'])
    expect([...el.querySelectorAll('.ispa-count__strip')].at(-1)).toBe(units)
    expect(el.firstElementChild!.getAttribute('aria-hidden')).toBe('true')
    expect(el.lastElementChild!.textContent).toBe('1,002')
  })
})

describe('ispa-countdown', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date('2027-01-01T00:00:00Z') }))
  const values = () => [...document.querySelectorAll('.ispa-countdown__value')].map((el) => el.textContent)

  it('counts down in the units asked for, and tells the page when the time is over', () => {
    const el = make('<ispa-countdown to="2027-01-01T01:00:03Z" units="minutes seconds" label="Sale ends" show-date="false">1 January</ispa-countdown>')
    const over = vi.fn()
    el.addEventListener('ispa:finish', over)
    expect([el.getAttribute('role'), el.getAttribute('aria-label')]).toEqual(['timer', 'Sale ends'])
    expect(values()).toEqual(['60', '03'])
    vi.advanceTimersByTime(2000)
    expect(values()).toEqual(['60', '01'])
    vi.advanceTimersByTime(3_601_000)
    expect(over).toHaveBeenCalledTimes(1)
    expect(el.querySelector('.ispa-countdown__ended')!.textContent).toBe('Ended')
    el.remove()
    expect(el.innerHTML).toBe('1 January')
    expect(el.hasAttribute('role')).toBe(false)
  })

  it('shows a date in the past as ended, and does not say that it ran out', () => {
    const over = vi.fn()
    document.addEventListener('ispa:finish', over)
    const el = make('<ispa-countdown to="2026-12-31T00:00:00Z" look="flip"></ispa-countdown>')
    expect(el.querySelector('.ispa-countdown__ended')).not.toBeNull()
    expect(el.querySelector('time')!.getAttribute('datetime')).toBe('2026-12-31T00:00:00.000Z')
    expect(over).not.toHaveBeenCalled()
    document.removeEventListener('ispa:finish', over)
  })
})

describe('ispa-editable-text', () => {
  const make2 = (input = '', tag = '') => {
    const el = make(`<ispa-editable-text class="ispa-editable-text" ${tag}><input class="ispa-editable-text__input" name="title" value="Spring" aria-label="Title" ${input}></ispa-editable-text>`)
    const native = el.querySelector('input')!
    const heard = vi.fn()
    el.addEventListener('change', heard)
    return { el, native, heard, shown: () => el.querySelector('.ispa-editable-text__text')!.textContent, edit: (text: string) => (button('Edit Title').click(), (native.value = text)) }
  }
  const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

  it('shows the value, edits it and tells the page once', () => {
    const { el, native, heard, shown, edit } = make2('', 'as="h2"')
    expect(el.querySelector('h2')!.textContent).toBe('Spring')
    expect(el.dataset.state).toBe('display')
    edit('Autumn')
    expect(document.activeElement).toBe(native)
    press(native, 'Enter')
    expect([shown(), native.value, el.dataset.state]).toEqual(['Autumn', 'Autumn', 'display'])
    expect(heard).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(button('Edit Title'))
  })

  it('goes back on Escape, and says nothing when nothing changed', () => {
    const { native, heard, shown, edit } = make2()
    edit('Autumn')
    press(native, 'Escape')
    expect([shown(), native.value]).toEqual(['Spring', 'Spring'])
    edit('Spring')
    press(native, 'Enter')
    expect(heard).not.toHaveBeenCalled()
  })

  it('does not take an empty text when the input is required', () => {
    const { el, native, edit } = make2('required')
    edit(' ')
    press(native, 'Enter')
    expect(el.querySelector('[role="alert"]')!.textContent).toBe('This field cannot be empty')
    expect(native.getAttribute('aria-invalid')).toBe('true')
    expect(el.dataset.state).toBe('editing')
  })

  it('waits for the page, and shows the reason when it refuses', async () => {
    const { el, native, heard, shown, edit } = make2()
    const answers = ['Already taken', '']
    el.addEventListener('ispa:save', (event) => (event as CustomEvent).detail.wait(Promise.resolve(answers.shift())))
    edit('Taken')
    press(native, 'Enter')
    expect(el.getAttribute('aria-busy')).toBe('true')
    await vi.waitFor(() => expect(el.querySelector('[role="alert"]')?.textContent).toBe('Already taken'))
    expect(heard).not.toHaveBeenCalled()
    press(native, 'Enter')
    await vi.waitFor(() => expect(shown()).toBe('Taken'))
    expect(heard).toHaveBeenCalledTimes(1)
  })

  it('leaves the native input alone when it goes', () => {
    const { el, native, edit } = make2()
    edit('Autumn')
    const parent = el.parentElement!
    el.remove()
    expect(el.children).toHaveLength(1)
    expect([el.firstElementChild, native.value]).toEqual([native, 'Spring'])
    parent.append(el)
    expect(el.querySelectorAll('.ispa-editable-text__text')).toHaveLength(1)
  })

  it('only shows a read-only value', () => {
    make2('readonly')
    expect(button('Edit Title')).toBeUndefined()
  })
})

describe('avatars', () => {
  it('shows the letters when the picture did not load', () => {
    make('<span class="ispa-avatar"><img class="ispa-avatar__image" src="x.png" alt="An"><span class="ispa-avatar__fallback">A</span></span>')
    const image = document.querySelector('img')!
    image.dispatchEvent(new Event('error'))
    expect(image.hidden).toBe(true)
  })
})
