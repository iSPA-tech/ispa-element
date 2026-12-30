import { describe, expect, it, vi } from 'vitest'
import { buildNodes, createComposition, createListbox, isImeKey, onDialogEscape, plainText, readsSame, searchNodes } from '../src/index.ts'

const key = (key: string, init: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
const typed = (isComposing: boolean, inputType = 'insertText') => new InputEvent('input', { isComposing, inputType })

describe('input methods', () => {
  it('knows a key of an input method, also in Safari, where the composition is over by then', () => {
    expect(isImeKey(key('Enter', { isComposing: true }))).toBe(true)
    expect(isImeKey(key('Enter', { keyCode: 229 }))).toBe(true)
    expect(isImeKey(key('Enter', { keyCode: 13 }))).toBe(false)
  })

  it('a list and a dialog leave such a key alone', () => {
    const onSelect = vi.fn()
    const list = createListbox({ count: () => 1, onSelect })
    list.setActive(0)
    expect(list.onKeydown(key('Enter', { keyCode: 229 }))).toBe(false)
    expect(onSelect).not.toHaveBeenCalled()
    const close = vi.fn()
    const stop = onDialogEscape(document.createElement('dialog'), close)
    window.dispatchEvent(key('Escape', { keyCode: 229 }))
    expect(close).not.toHaveBeenCalled()
    window.dispatchEvent(key('Escape'))
    expect(close).toHaveBeenCalledOnce()
    stop()
  })

  it('tells finished text from unfinished text', () => {
    const composition = createComposition()
    expect(composition.holds(typed(false))).toBe(false)
    composition.start()
    expect(composition.holds(typed(true, 'insertCompositionText'))).toBe(true)
    // The last text of a composition can come with a no. An event of a page says nothing.
    expect(composition.holds(typed(false, 'insertFromComposition'))).toBe(true)
    expect(composition.holds(new Event('input'))).toBe(true)
    expect(composition.end()).toBe(true)
    expect(composition.end()).toBe(false)
    expect(composition.holds(new Event('input'))).toBe(false)
  })

  it('tells of a pause once, and not after an end', () => {
    vi.useFakeTimers()
    const composition = createComposition()
    const tell = vi.fn()
    composition.start()
    for (const text of ['h', 'he', 'her']) {
      composition.paused(() => tell(text))
      vi.advanceTimersByTime(300)
    }
    expect(tell).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(tell.mock.calls).toEqual([['her']])
    vi.advanceTimersByTime(5000)
    expect(tell).toHaveBeenCalledOnce()
    // The end, an ordinary key and `forget` each stop the wait.
    for (const stop of [() => composition.end(), () => composition.holds(typed(false)), () => composition.forget()]) {
      composition.start()
      composition.paused(tell)
      stop()
      vi.advanceTimersByTime(5000)
    }
    expect(tell).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })

  it('does not stay deaf when the end was lost', () => {
    const composition = createComposition()
    composition.start()
    expect(composition.holds(typed(false))).toBe(false)
    expect(composition.on).toBe(false)
  })

  it('compares composed and decomposed text, and keeps the accents', () => {
    for (const name of ['Nguyễn Minh Vương', 'Đặng Thị Ngọc Hân', 'Đường Nguyễn Thị Minh Khai']) {
      expect(name.normalize('NFD')).not.toBe(name)
      expect(readsSame(name, name.normalize('NFD'))).toBe(true)
      expect(plainText(name.normalize('NFD'))).toBe(plainText(name))
    }
    expect(readsSame('Hân', 'Han')).toBe(false)
    const nodes = buildNodes([{ value: 1, label: 'Quản lý độc giả'.normalize('NFD') }], {})
    expect(searchNodes(nodes, 'độc')).toHaveLength(1)
  })
})
