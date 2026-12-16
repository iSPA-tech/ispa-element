import { afterEach, describe, expect, it, vi } from 'vitest'
import { CODE_GROUP_EVENT, chooseCodeTab, readCodeTab, watchCodeTab } from '../src/code-group.ts'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('code group', () => {
  it('reads nothing when nothing was chosen', () => {
    expect(readCodeTab('install')).toBeNull()
  })

  it('stores the chosen label under ispa.code-block.<group>', () => {
    chooseCodeTab('install', 'pnpm')
    expect(localStorage.getItem('ispa.code-block.install')).toBe('pnpm')
    expect(readCodeTab('install')).toBe('pnpm')
  })

  it('tells the window, with the group, the label and the sender', () => {
    const seen = vi.fn()
    window.addEventListener(CODE_GROUP_EVENT, seen)
    const sender = {}
    chooseCodeTab('install', 'npm', sender)
    window.removeEventListener(CODE_GROUP_EVENT, seen)
    const detail = (seen.mock.calls[0]![0] as CustomEvent).detail
    expect(detail).toEqual({ group: 'install', label: 'npm', source: sender })
  })

  it('a watcher hears other blocks of its group, not itself and not other groups', () => {
    const me = {}
    const heard: string[] = []
    const stop = watchCodeTab('install', (label) => heard.push(label), me)
    chooseCodeTab('install', 'yarn', {})
    chooseCodeTab('install', 'bun', me)
    chooseCodeTab('other', 'npm', {})
    stop()
    chooseCodeTab('install', 'npm', {})
    expect(heard).toEqual(['yarn'])
  })

  it('a watcher follows the storage event of its key', () => {
    const heard: string[] = []
    const stop = watchCodeTab('install', (label) => heard.push(label))
    window.dispatchEvent(new StorageEvent('storage', { key: 'ispa.code-block.install', newValue: 'bun' }))
    window.dispatchEvent(new StorageEvent('storage', { key: 'ispa.code-block.install', newValue: null }))
    window.dispatchEvent(new StorageEvent('storage', { key: 'ispa.code-block.other', newValue: 'x' }))
    stop()
    expect(heard).toEqual(['bun'])
  })

  it('blocked storage is ignored, and the event still goes out', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readCodeTab('install')).toBeNull()
    const heard: string[] = []
    const stop = watchCodeTab('install', (label) => heard.push(label))
    expect(() => chooseCodeTab('install', 'npm', {})).not.toThrow()
    stop()
    expect(heard).toEqual(['npm'])
  })
})
