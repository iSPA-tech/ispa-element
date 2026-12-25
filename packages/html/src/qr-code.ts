import { bemClasses, qrCodeRecipe, qrMatrix, qrPath, qrSvgFile, saveTextFile, type QrLevel } from '@ispa-tech/element-core'
import { draw, escapeText, fill, IspaElement, textOf } from './base.ts'

/**
 * `<ispa-qr-code class="ispa-qr-code" value="https://…">`: draws the code. What the page wrote in the tag, such as the link itself, shows
 * while there is no script. Attributes: `size` in pixels (160), `ecc` (`L`, `M`, `Q`, `H`; always `H` with an `icon`), `icon` (address of a
 * picture for the middle), `label` (what a screen reader says), `color="primary"`, and `download` for a button that saves it as an SVG file.
 */
export class IspaQrCode extends IspaElement {
  static observedAttributes = ['value', 'size', 'ecc', 'icon', 'label', 'color', 'download']

  protected start(): () => void {
    const { parts } = bemClasses(qrCodeRecipe, { color: this.getAttribute('color') ?? undefined })
    const text = (key: string, fallback: string) => escapeText(textOf(this, `ispa.qr-code.${key}`, fallback))
    const icon = this.getAttribute('icon')
    const ecc = this.getAttribute('ecc') ?? 'M'
    const matrix = qrMatrix(this.getAttribute('value') ?? '', (icon ? 'H' : ['L', 'M', 'Q', 'H'].includes(ecc) ? ecc : 'M') as QrLevel)
    const code = matrix && qrPath(matrix)
    const side = Number(this.getAttribute('size')) || 160
    const frame = draw(
      `<span class="${parts.frame}" style="width: ${side}px; height: ${side}px">${
        code
          ? `<svg role="img" aria-label="${escapeText(this.getAttribute('label') ?? '') || text('label', 'QR code')}" viewBox="0 0 ${code.size} ${code.size}" shape-rendering="crispEdges" class="${parts.code}"><path d="${code.d}" fill="currentColor"/></svg>` +
            (icon ? `<img src="${escapeText(icon)}" alt="" class="${parts.icon}">` : '')
          : `<span class="${parts.error}">${text('error', 'This text is too long for a QR code')}</span>`
      }</span>`,
    )
    if (!code || !this.hasAttribute('download')) return fill(this, frame)
    const save = draw(`<button type="button" class="${parts.download}">${text('download', 'Download')}</button>`)
    save.addEventListener('click', () => saveTextFile(qrSvgFile(code, getComputedStyle(frame.firstElementChild!).color), 'qr-code.svg'))
    return fill(this, frame, save)
  }
}
