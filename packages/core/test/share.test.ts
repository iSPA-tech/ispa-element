import { afterEach, describe, expect, it, vi } from 'vitest'
import { placeShareMenu, canNativeShare, nativeShare, shareTargets } from '../src/share.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
})

describe('placeShareMenu', () => {
  it('opens from the end edge only when the menu would leave the window', () => {
    document.body.innerHTML = '<details open><summary>S</summary><div data-part="menu"></div></details>'
    const root = document.querySelector('details')!
    const at = (left: number, right: number) => (root.querySelector('div')!.getBoundingClientRect = () => ({ left, right }) as DOMRect)
    at(100, 292)
    placeShareMenu(root)
    expect(root.dataset.side).toBeUndefined()
    at(window.innerWidth - 50, window.innerWidth + 142)
    placeShareMenu(root)
    expect(root.dataset.side).toBe('end')
  })
})

describe('shareTargets', () => {
  const url = 'https://example.com/a b?x=1&y=2#top'
  const title = 'Spring "sale" & more: Đào tạo'

  it('builds one encoded link for each id, in the order given', () => {
    const list = shareTargets(url, title, ['facebook', 'x', 'linkedin', 'email'])
    expect(list.map((t) => t.id)).toEqual(['facebook', 'x', 'linkedin', 'email'])
    const u = encodeURIComponent(url)
    const t = encodeURIComponent(title)
    expect(list[0]!.href).toBe(`https://www.facebook.com/sharer/sharer.php?u=${u}`)
    expect(list[1]!.href).toBe(`https://x.com/intent/post?url=${u}&text=${t}`)
    expect(list[2]!.href).toBe(`https://www.linkedin.com/sharing/share-offsite/?url=${u}`)
    expect(list[3]!.href).toBe(`mailto:?subject=${t}&body=${u}`)
  })

  it('never lets the url or the title break out of its place in the link', () => {
    const [x] = shareTargets('https://e.com/?a=1&b=2', 'a&url=evil', ['x'])
    expect(new URL(x!.href).searchParams.get('url')).toBe('https://e.com/?a=1&b=2')
    expect(new URL(x!.href).searchParams.get('text')).toBe('a&url=evil')
  })

  it('skips an id it does not know and repeats nothing', () => {
    expect(shareTargets(url, title, ['x', 'nope' as never, 'x']).map((t) => t.id)).toEqual(['x'])
  })

  it('works with an empty title and no ids', () => {
    expect(shareTargets(url, '', ['email'])[0]!.href).toContain('mailto:?subject=&body=')
    expect(shareTargets(url, title, [])).toEqual([])
  })
})

describe('canNativeShare', () => {
  it('is true when navigator.share exists in a secure context', () => {
    vi.stubGlobal('navigator', { share: () => Promise.resolve() })
    expect(canNativeShare()).toBe(true)
  })

  it('is false without navigator.share (desktop Firefox) or on an insecure page', () => {
    vi.stubGlobal('navigator', {})
    expect(canNativeShare()).toBe(false)
    vi.stubGlobal('navigator', { share: () => Promise.resolve() })
    Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true })
    expect(canNativeShare()).toBe(false)
  })
})

describe('nativeShare', () => {
  it('passes the url and the title and says it was shared', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { share })
    expect(await nativeShare('https://e.com', 'T')).toBe('shared')
    expect(share).toHaveBeenCalledWith({ url: 'https://e.com', title: 'T' })
  })

  it('a cancelled share (AbortError) is its own answer, not a failure', async () => {
    vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError')) })
    expect(await nativeShare('https://e.com', 'T')).toBe('cancelled')
  })

  it('any other error is a failure, so the caller can show the menu', async () => {
    vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new DOMException('no', 'NotAllowedError')) })
    expect(await nativeShare('https://e.com', 'T')).toBe('failed')
    vi.stubGlobal('navigator', {})
    expect(await nativeShare('https://e.com', 'T')).toBe('failed')
  })
})
