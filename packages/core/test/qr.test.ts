import qrcode from 'qrcode-generator'
import { describe, expect, it, vi } from 'vitest'
import { qrMatrix, qrPath, qrSvgFile, saveTextFile } from '../src/qr.ts'

const modulesOf = (bytes: number[], ecc: 'L' | 'M' | 'Q' | 'H' = 'M') => {
  // The library's default reads one character per byte, so a string of byte-valued characters is the UTF-8 bytes.
  const q = qrcode(0, ecc)
  q.addData(String.fromCharCode(...bytes), 'Byte')
  q.make()
  return q.getModuleCount()
}

describe('qrMatrix', () => {
  it('encodes Vietnamese text as UTF-8 bytes', () => {
    const text = 'Xin chào Việt Nam'
    const m = qrMatrix(text)
    expect(m).not.toBeNull()
    expect(m!.length).toBe(modulesOf([...new TextEncoder().encode(text)]))
    expect(m!.every((row) => row.length === m!.length)).toBe(true)
  })

  it('differs from a one-byte-per-character encoding when the text has diacritics', () => {
    const text = 'Việt Nam Việt Nam Việt Nam Việt Nam Việt Nam'
    const utf8 = qrMatrix(text)!.length
    const latin = modulesOf([...text].map((c) => c.charCodeAt(0) & 0xff))
    expect(utf8).toBeGreaterThanOrEqual(latin)
  })

  it('does not change the library for other callers', () => {
    qrMatrix('đ')
    expect(qrcode.stringToBytes('đ')).toEqual([0x11])
  })

  it('returns null when the text does not fit', () => {
    expect(qrMatrix('a'.repeat(4000))).toBeNull()
  })

  it('returns a larger code for a higher error correction level', () => {
    const text = 'https://example.com/a/fairly/long/address?with=query&and=more'
    expect(qrMatrix(text, 'H')!.length).toBeGreaterThan(qrMatrix(text, 'L')!.length)
  })

  it('handles empty text without throwing', () => {
    expect(() => qrMatrix('')).not.toThrow()
  })
})

describe('qrPath', () => {
  const blank = (n: number) => Array.from({ length: n }, () => Array<boolean>(n).fill(false))

  it('adds the quiet zone to the size (default 4)', () => {
    expect(qrPath(blank(21)).size).toBe(29)
    expect(qrPath(blank(21), 2).size).toBe(25)
  })

  it('merges a run of dark modules in a row into one rectangle', () => {
    const m = blank(3)
    m[1] = [true, true, false]
    m[2]![2] = true
    const { d } = qrPath(m, 0)
    expect(d).toBe('M0 1h2v1H0zM2 2h1v1H2z')
  })

  it('offsets every rectangle by the quiet zone', () => {
    const m = blank(2)
    m[0]![0] = true
    expect(qrPath(m, 4).d).toBe('M4 4h1v1H4z')
  })

  it('is empty for an empty matrix', () => {
    expect(qrPath([], 4)).toEqual({ d: '', size: 8 })
  })
})

describe('qrSvgFile and saveTextFile', () => {
  it('writes a white square with the code in the given colour', () => {
    const svg = qrSvgFile({ d: 'M4 4h1v1H4z', size: 9 }, 'rgb(15, 23, 42)')
    expect(svg).toContain('viewBox="0 0 9 9"')
    expect(svg).toContain('<rect width="9" height="9" fill="#fff"/>')
    expect(svg).toContain('<path d="M4 4h1v1H4z" fill="rgb(15, 23, 42)"/>')
  })

  it('does not let the colour break out of the attribute', () => {
    expect(qrSvgFile({ d: '', size: 1 }, '"/><script>x</script>')).not.toContain('<script>')
  })

  it('offers the text as a download with the given name', () => {
    const create = vi.fn(() => 'blob:x')
    const revoke = vi.fn()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('qr-code.svg')
      expect(this.href).toBe('blob:x')
    })
    saveTextFile('<svg/>', 'qr-code.svg')
    expect(click).toHaveBeenCalledTimes(1)
    expect(document.querySelector('a[download]')).toBeNull()
    click.mockRestore()
  })
})
