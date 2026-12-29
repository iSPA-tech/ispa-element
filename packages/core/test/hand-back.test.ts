import { afterEach, describe, expect, it } from 'vitest'
import { handBack, placeOf } from '../src/hand-back.ts'

afterEach(() => void (document.body.innerHTML = ''))

describe('handBack, while the control cannot take the focus', () => {
  const page = (area = '') => {
    document.body.innerHTML = `<section ${area}><button>Edit</button></section><input>`
    const [section, button, input] = ['section', 'button', 'input'].map((tag) => document.querySelector<HTMLElement>(tag)!) as [HTMLElement, HTMLElement, HTMLElement]
    const place = placeOf([button])
    button.setAttribute('disabled', '')
    handBack(place)
    return { section, button, input }
  }

  it('waits on the area around it without a ring around the whole area, and leaves no style behind', () => {
    const { section, input } = page()
    expect(document.activeElement).toBe(section)
    expect(section.style.outline).toBe('none')
    input.focus()
    expect([section.getAttribute('tabindex'), section.style.outline]).toEqual([null, ''])
  })

  it('keeps the outline that the page had written on the area', () => {
    const { section, input } = page('style="outline: red solid 1px"')
    input.focus()
    expect(section.style.outline).toBe('red solid 1px')
  })

  it('leaves the ring of an area that could take the focus before', () => {
    const { section } = page('tabindex="0"')
    expect(document.activeElement).toBe(section)
    expect(section.style.outline).toBe('')
  })
})
