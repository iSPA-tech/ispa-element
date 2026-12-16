import qrcode from 'qrcode-generator'

export type QrLevel = 'L' | 'M' | 'Q' | 'H'

/** UTF-8 bytes of a string, as the plain number array the library reads. */
const utf8 = (text: string): number[] => Array.from(new TextEncoder().encode(text))

/**
 * The QR modules for `text` (true is dark), or `null` when the text does not fit in any QR version.
 * The text is stored as UTF-8 bytes, so Vietnamese diacritics scan back unchanged. The library's own default keeps
 * one byte per character, so the encoder is swapped in only while the data is added and then put back.
 */
export function qrMatrix(text: string, ecc: QrLevel = 'M'): boolean[][] | null {
  const original = qrcode.stringToBytes
  try {
    const code = qrcode(0, ecc)
    qrcode.stringToBytes = utf8
    try {
      code.addData(text, 'Byte')
    } finally {
      qrcode.stringToBytes = original
    }
    code.make()
    const n = code.getModuleCount()
    return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => code.isDark(r, c)))
  } catch {
    return null
  }
}

/**
 * One SVG path for the dark modules: a 1 by 1 square per module, merged along each row run, in a square of side
 * `size` (the modules plus the quiet zone on each side, default 4).
 */
export function qrPath(matrix: boolean[][], quiet = 4): { d: string; size: number } {
  const size = matrix.length + quiet * 2
  let d = ''
  matrix.forEach((row, r) => {
    let c = 0
    while (c < row.length) {
      if (!row[c]) {
        c++
        continue
      }
      const start = c
      while (c < row.length && row[c]) c++
      d += `M${start + quiet} ${r + quiet}h${c - start}v1H${start + quiet}z`
    }
  })
  return { d, size }
}

/** A standalone SVG file for a `qrPath` result: a white square with the code in `fill`. */
export function qrSvgFile(code: { d: string; size: number }, fill: string): string {
  const color = fill.replace(/[^#a-zA-Z0-9(),.% /-]/g, '')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${code.size} ${code.size}" width="${code.size * 8}" height="${code.size * 8}" shape-rendering="crispEdges"><rect width="${code.size}" height="${code.size}" fill="#fff"/><path d="${code.d}" fill="${color}"/></svg>`
}

/** Offer `text` as a file download named `name` (an `<a download>` on a temporary object URL). */
export function saveTextFile(text: string, name: string, type = 'image/svg+xml'): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
