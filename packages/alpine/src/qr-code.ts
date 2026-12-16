import { qrMatrix, qrPath, qrSvgFile, saveTextFile, type QrLevel } from '@ispa-tech/element-core'

export type QrCodeOptions = {
  /** The text or link to encode. */
  value: string
  /** Error correction level. Default `M`; the server already writes `H` when there is an icon. */
  ecc?: QrLevel
}

/**
 * `x-data="ispaQrCode({ value, ecc })"` on the root of a `<x-ispa::qr-code>`. The server writes an empty square of
 * the final size; this script fills in the code: `d` and `box` feed the `<path>` and the `viewBox`, `ready` and `failed`
 * show the code or the error square (a value too long for a QR code sets `failed`, it does not throw). `save()`
 * downloads `qr-code.svg` in the colour the code is drawn in.
 */
export function ispaQrCode(options: QrCodeOptions) {
  return {
    d: '',
    box: '0 0 1 1',
    ready: false,
    failed: false,
    init(this: { d: string; box: string; ready: boolean; failed: boolean; $el: HTMLElement }) {
      const matrix = qrMatrix(options.value, options.ecc ?? 'M')
      if (!matrix) {
        this.failed = true
        this.$el.dataset.state = 'error'
        return
      }
      const code = qrPath(matrix)
      this.d = code.d
      this.box = `0 0 ${code.size} ${code.size}`
      this.ready = true
      this.$el.dataset.state = 'ready'
    },
    save(this: { d: string; box: string; $el: HTMLElement }) {
      const size = Number(this.box.split(' ')[2])
      const svg = this.$el.querySelector('svg')
      saveTextFile(qrSvgFile({ d: this.d, size }, svg ? getComputedStyle(svg).color : '#000'), 'qr-code.svg')
    },
  }
}
