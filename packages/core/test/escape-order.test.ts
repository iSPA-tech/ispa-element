import { afterEach, describe, expect, it } from 'vitest'
import { isUnderDialog, onDialogEscape } from '../src/modal-dialog.ts'

const stops: Array<() => void> = []
afterEach(() => {
  stops.splice(0).forEach((stop) => stop())
  document.body.innerHTML = ''
})
const add = <K extends keyof HTMLElementTagNameMap>(tag: K, parent: Element = document.body) => parent.appendChild(document.createElement(tag))
const dialog = (parent?: Element) => {
  const el = add('dialog', parent)
  el.setAttribute('open', '')
  return el
}
/** An Escape as it arrives from `target`. */
const escape = (target: Element) => {
  let seen!: Event
  target.addEventListener('keydown', (event) => (seen = event), { once: true })
  target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  return seen
}

describe('isUnderDialog', () => {
  it('is false while no dialog is open', () => {
    expect(isUnderDialog(add('div'), escape(document.body))).toBe(false)
  })
  it('is true for a layer outside the dialog the key was pressed in, one that Escape does not know of too', () => {
    const layer = add('div')
    expect(isUnderDialog(layer, escape(add('input', dialog())))).toBe(true)
  })
  it('is false for a layer inside the dialog the key was pressed in', () => {
    const box = dialog()
    expect(isUnderDialog(add('div', box), escape(add('input', box)))).toBe(false)
  })
  it('asks the dialog that took Escape last when the key comes from the body', () => {
    const lower = dialog()
    const top = dialog()
    stops.push(onDialogEscape(lower, () => {}), onDialogEscape(top, () => {}))
    expect(isUnderDialog(add('div', lower), escape(document.body))).toBe(true)
    expect(isUnderDialog(add('div', top), escape(document.body))).toBe(false)
  })
})
