import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stickyHeaderState, watchStickyHeader, type HeaderState } from '../src/sticky-header.ts'

const opts = { hide: true, offset: 64, locked: false }

describe('stickyHeaderState', () => {
  it('is top at the very top', () => {
    expect(stickyHeaderState('pinned', { y: 0, direction: 'up' }, opts)).toBe('top')
  })
  it('stays pinned before the offset, whatever the direction', () => {
    expect(stickyHeaderState('top', { y: 30, direction: 'down' }, opts)).toBe('pinned')
    expect(stickyHeaderState('pinned', { y: 64, direction: 'down' }, opts)).toBe('pinned')
  })
  it('hides when scrolling down past the offset and shows on scroll up', () => {
    expect(stickyHeaderState('pinned', { y: 300, direction: 'down' }, opts)).toBe('hidden')
    expect(stickyHeaderState('hidden', { y: 280, direction: 'up' }, opts)).toBe('pinned')
  })
  it('keeps the last state when the move was zero or only a resize', () => {
    expect(stickyHeaderState('hidden', { y: 300, direction: 'none' }, opts)).toBe('hidden')
    expect(stickyHeaderState('top', { y: 300, direction: 'none' }, opts)).toBe('pinned')
  })
  it('never hides with hide off, or while locked by focus or an open menu', () => {
    expect(stickyHeaderState('pinned', { y: 300, direction: 'down' }, { ...opts, hide: false })).toBe('pinned')
    expect(stickyHeaderState('pinned', { y: 300, direction: 'down' }, { ...opts, locked: true })).toBe('pinned')
    expect(stickyHeaderState('hidden', { y: 300, direction: 'down' }, { ...opts, locked: true })).toBe('pinned')
  })
})

describe('watchStickyHeader', () => {
  let frames: Array<() => void> = []
  const setScroll = (y: number) => {
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
    window.dispatchEvent(new Event('scroll'))
    const queued = frames
    frames = []
    queued.forEach((fn) => fn())
  }
  let root: HTMLElement
  let seen: HeaderState[]
  let stop: () => void
  beforeEach(() => {
    frames = []
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => frames.push(fn))
    vi.stubGlobal('cancelAnimationFrame', () => {})
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 3000, configurable: true })
    setScroll(0)
    document.body.innerHTML = '<header id="h"><a id="link" href="/">Home</a><details id="menu"><summary>Menu</summary><a href="/x">X</a></details></header><button id="out">Out</button>'
    root = document.getElementById('h')!
    seen = []
    stop = watchStickyHeader(root, { hide: true, offset: 64 }, (s) => seen.push(s))
  })
  afterEach(() => {
    stop()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('reports top at the start and follows the scroll', () => {
    expect(seen.at(-1)).toBe('top')
    setScroll(300)
    expect(seen.at(-1)).toBe('hidden')
    setScroll(250)
    expect(seen.at(-1)).toBe('pinned')
  })

  it('shows at once when focus moves into a hidden header and keeps it shown while focus is inside', () => {
    setScroll(300)
    expect(seen.at(-1)).toBe('hidden')
    document.getElementById('link')!.focus()
    expect(seen.at(-1)).toBe('pinned')
    setScroll(500)
    expect(seen.at(-1)).toBe('pinned')
    document.getElementById('out')!.focus()
    setScroll(700)
    expect(seen.at(-1)).toBe('hidden')
  })

  it('stays shown while a details or an expanded control inside is open', () => {
    setScroll(300)
    const menu = document.getElementById('menu') as HTMLDetailsElement
    menu.open = true
    setScroll(500)
    expect(seen.at(-1)).toBe('pinned')
    menu.open = false
    setScroll(700)
    expect(seen.at(-1)).toBe('hidden')
    root.insertAdjacentHTML('beforeend', '<button aria-expanded="true">More</button>')
    setScroll(900)
    expect(seen.at(-1)).toBe('pinned')
  })

  it('does not report the same state twice in a row', () => {
    setScroll(300)
    setScroll(400)
    setScroll(500)
    expect(seen.filter((s) => s === 'hidden')).toHaveLength(1)
  })

  it('cleanup removes the listeners', () => {
    stop()
    const count = seen.length
    document.getElementById('link')!.focus()
    setScroll(900)
    expect(seen).toHaveLength(count)
  })
})
