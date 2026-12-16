import { afterEach, describe, expect, it, vi } from 'vitest'
import { REVEAL_EVENT, panelIndexOf, requestReveal } from '../src/field-reveal.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('requestReveal', () => {
  it('dispatches a bubbling ispa:reveal event from the element', () => {
    document.body.innerHTML = '<div id="root"><section><input id="field"></section></div>'
    const seen = vi.fn()
    document.getElementById('root')!.addEventListener(REVEAL_EVENT, seen)
    requestReveal(document.getElementById('field')!)
    expect(REVEAL_EVENT).toBe('ispa:reveal')
    expect(seen).toHaveBeenCalledOnce()
    expect((seen.mock.calls[0]![0] as Event).target).toBe(document.getElementById('field'))
    expect((seen.mock.calls[0]![0] as Event).bubbles).toBe(true)
  })
})

describe('panelIndexOf', () => {
  const html = `<div id="root">
    <div data-part="bar"><button></button></div>
    <div data-part="panel" id="a"><input id="in-a"></div>
    <div data-part="panel" id="b">
      <div id="inner"><div data-part="panel" id="inner-a"><input id="in-inner"></div></div>
    </div>
  </div>`

  it('is the position of the own panel that holds the target, counting panels only', () => {
    document.body.innerHTML = html
    const root = document.getElementById('root')!
    expect(panelIndexOf(root, document.getElementById('in-a'), '[data-part="panel"]')).toBe(0)
    expect(panelIndexOf(root, document.getElementById('b'), '[data-part="panel"]')).toBe(1)
  })

  it('finds the outer panel for a target inside a nested one, not the nested panel', () => {
    document.body.innerHTML = html
    const root = document.getElementById('root')!
    expect(panelIndexOf(root, document.getElementById('in-inner'), '[data-part="panel"]')).toBe(1)
    expect(panelIndexOf(document.getElementById('inner')!, document.getElementById('in-inner'), '[data-part="panel"]')).toBe(0)
  })

  it('is -1 for a target outside every panel, or no target', () => {
    document.body.innerHTML = html
    const root = document.getElementById('root')!
    expect(panelIndexOf(root, root.querySelector('button'), '[data-part="panel"]')).toBe(-1)
    expect(panelIndexOf(root, null, '[data-part="panel"]')).toBe(-1)
    expect(panelIndexOf(root, window, '[data-part="panel"]')).toBe(-1)
  })
})
