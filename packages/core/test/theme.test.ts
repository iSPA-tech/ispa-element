import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, changeTheme, readTheme, resolveTheme, showTheme, watchSystemTheme, watchTheme } from '../src/theme.ts'

type Listener = (event: { matches: boolean }) => void
let dark = false
let listeners: Listener[] = []
const query = vi.fn()

function stubMedia(reduce = false) {
  vi.stubGlobal('matchMedia', (q: string) => {
    query(q)
    if (q.includes('reduce')) return { matches: reduce, media: q }
    return {
      get matches() {
        return dark
      },
      media: q,
      addEventListener: (_: string, fn: Listener) => listeners.push(fn),
      removeEventListener: (_: string, fn: Listener) => (listeners = listeners.filter((l) => l !== fn)),
    }
  })
}

beforeEach(() => {
  dark = false
  listeners = []
  query.mockReset()
  stubMedia()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  delete (document as unknown as Record<string, unknown>).startViewTransition
})

describe('theme', () => {
  it('reads system when nothing is stored, or when the stored value is not a choice', () => {
    expect(readTheme()).toBe('system')
    localStorage.setItem('ispa.theme', 'purple')
    expect(readTheme()).toBe('system')
  })

  it('reads the stored choice', () => {
    localStorage.setItem('ispa.theme', 'dark')
    expect(readTheme()).toBe('dark')
  })

  it('blocked storage reads as system and does not stop applyTheme', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readTheme()).toBe('system')
    expect(() => applyTheme('dark')).not.toThrow()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('resolves system by the OS and the others as they are', () => {
    expect(resolveTheme('light')).toBe('light')
    expect(resolveTheme('dark')).toBe('dark')
    expect(resolveTheme('system')).toBe('light')
    dark = true
    expect(resolveTheme('system')).toBe('dark')
  })

  it('applyTheme sets data-theme to the resolved theme and stores the choice', () => {
    applyTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('ispa.theme')).toBe('dark')
    dark = true
    applyTheme('system')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('ispa.theme')).toBe('system')
    applyTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('applying what is already stored writes nothing', () => {
    const set = vi.spyOn(Storage.prototype, 'setItem')
    applyTheme(readTheme())
    expect(set).not.toHaveBeenCalled()
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('watchTheme hears every applyTheme with the choice, until the cleanup', () => {
    const heard: string[] = []
    const stop = watchTheme((choice) => heard.push(choice))
    applyTheme('dark')
    applyTheme('system')
    stop()
    applyTheme('light')
    expect(heard).toEqual(['dark', 'system'])
  })

  it('showTheme applies and tells it, and stores nothing', () => {
    localStorage.setItem('ispa.theme', 'light')
    const heard: string[] = []
    const stop = watchTheme((choice) => heard.push(choice))
    dark = true
    showTheme('system')
    stop()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(heard).toEqual(['system'])
    expect(localStorage.getItem('ispa.theme')).toBe('light')
  })

  it('watchTheme shows a choice that another tab stored, and passes over other keys', () => {
    const heard: string[] = []
    const stop = watchTheme((choice) => heard.push(choice))
    localStorage.setItem('ispa.theme', 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: 'cart' }))
    expect(heard).toEqual([])
    window.dispatchEvent(new StorageEvent('storage', { key: 'ispa.theme', newValue: 'dark' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    localStorage.clear()
    window.dispatchEvent(new StorageEvent('storage', { key: null }))
    expect(document.documentElement.dataset.theme).toBe('light')
    stop()
    window.dispatchEvent(new StorageEvent('storage', { key: 'ispa.theme' }))
    expect(heard).toEqual(['dark', 'system'])
  })

  it('a choice of another tab is shown once, however many watch', () => {
    const [first, second] = [vi.fn(), vi.fn()]
    const stops = [watchTheme(first), watchTheme(second)]
    localStorage.setItem('ispa.theme', 'dark')
    window.dispatchEvent(new StorageEvent('storage', { key: 'ispa.theme' }))
    expect([first.mock.calls, second.mock.calls]).toEqual([[['dark']], [['dark']]])
    // One that stops, also twice, does not stop the other.
    stops[0]!()
    stops[0]!()
    window.dispatchEvent(new StorageEvent('storage', { key: 'ispa.theme' }))
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 2])
    stops[1]!()
    window.dispatchEvent(new StorageEvent('storage', { key: 'ispa.theme' }))
    expect(second).toHaveBeenCalledTimes(2)
  })

  it('watchSystemTheme calls back on an OS change and the cleanup stops it', () => {
    const seen = vi.fn()
    const stop = watchSystemTheme(seen)
    expect(listeners).toHaveLength(1)
    listeners[0]!({ matches: true })
    expect(seen).toHaveBeenCalledTimes(1)
    stop()
    expect(listeners).toHaveLength(0)
  })

  it('watchSystemTheme does nothing where matchMedia is missing', () => {
    vi.stubGlobal('matchMedia', undefined)
    expect(() => watchSystemTheme(() => {})()).not.toThrow()
  })

  describe('changeTheme', () => {
    const transition = (callback?: () => void) => {
      const animate = vi.fn()
      document.documentElement.animate = animate as unknown as typeof document.documentElement.animate
      ;(document as unknown as Record<string, unknown>).startViewTransition = vi.fn((update: () => void) => {
        update()
        callback?.()
        return { ready: Promise.resolve() }
      })
      return animate
    }
    const button = () => {
      const el = document.createElement('button')
      el.getBoundingClientRect = () => ({ left: 100, top: 20, width: 40, height: 20, right: 140, bottom: 40, x: 100, y: 20, toJSON: () => ({}) })
      return el
    }

    it('without reveal it just applies', () => {
      const animate = transition()
      changeTheme('dark', { from: button() })
      expect(document.documentElement.dataset.theme).toBe('dark')
      expect(document.startViewTransition).not.toHaveBeenCalled()
      expect(animate).not.toHaveBeenCalled()
    })

    it('without startViewTransition it just applies', () => {
      changeTheme('dark', { from: button(), reveal: true })
      expect(document.documentElement.dataset.theme).toBe('dark')
    })

    it('under reduced motion it just applies', () => {
      stubMedia(true)
      transition()
      changeTheme('dark', { from: button(), reveal: true })
      expect(document.startViewTransition).not.toHaveBeenCalled()
      expect(document.documentElement.dataset.theme).toBe('dark')
    })

    it('reveals a circle from the centre of the button for 400ms on the new view', async () => {
      const animate = transition()
      Object.defineProperty(window, 'innerWidth', { value: 1000, configurable: true })
      Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
      changeTheme('dark', { from: button(), reveal: true })
      expect(document.documentElement.dataset.theme).toBe('dark')
      await Promise.resolve()
      await Promise.resolve()
      const reveal = animate.mock.calls.find(([, options]) => options.pseudoElement === '::view-transition-new(root)')!
      expect(reveal[1].duration).toBe(400)
      const [from, to] = reveal[0].clipPath as string[]
      expect(from).toBe('circle(0px at 120px 30px)')
      // The radius reaches the farthest corner: from (120, 30) that is (1000, 800).
      expect(to).toBe(`circle(${Math.hypot(880, 770)}px at 120px 30px)`)
      // The old view stays whole under the reveal.
      expect(animate.mock.calls.some(([, options]) => options.pseudoElement === '::view-transition-old(root)')).toBe(true)
    })
  })
})
