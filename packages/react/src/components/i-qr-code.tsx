'use client'

/*
 * What it does: A QR code for a link or a short text, drawn as one SVG path, with an optional centre icon and a download button.
 * Needs: @ispa-tech/element-css/qr-code.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/qr-code
 */
import { bemClasses, qrCodeRecipe, qrMatrix, qrPath, qrSvgFile, saveTextFile, type QrLevel } from '@ispa-tech/element-core'
import { useMemo, useRef, type HTMLAttributes } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IQrCodeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color' | 'children'> {
  /** The text or link to encode. */
  value: string
  /** Side of the code in pixels. */
  size?: number
  /** Error correction level: `L`, `M`, `Q` or `H`. Forced to `H` when `icon` is set. */
  ecc?: string
  /** An image URL drawn in the centre. */
  icon?: string
  /** Accessible name of the image. */
  label?: string
  /** Show a button that saves the code as `qr-code.svg`. */
  download?: boolean
  /** Colour of the dark squares: `ink` or `primary`. */
  color?: string
}

export function IQrCode({ value, size = 160, ecc = 'M', icon, label, download, color, className, ...rest }: IQrCodeProps) {
  const { t } = useIspaConfig()
  const { root, parts } = bemClasses(qrCodeRecipe, { color })
  const level = (icon ? 'H' : ['L', 'M', 'Q', 'H'].includes(ecc) ? ecc : 'M') as QrLevel
  const code = useMemo(() => {
    const matrix = qrMatrix(value, level)
    return matrix ? qrPath(matrix) : null
  }, [value, level])
  const svg = useRef<SVGSVGElement>(null)
  const side = `${size}px`

  const save = () => {
    if (code) saveTextFile(qrSvgFile(code, svg.current ? getComputedStyle(svg.current).color : '#000'), 'qr-code.svg')
  }
  return (
    <div {...rest} className={cx('i-qr-code', root, className)} data-state={code ? 'ready' : 'error'}>
      <div className={parts.frame} style={{ width: side, height: side }} data-part="frame">
        {code ? (
          <svg ref={svg} role="img" aria-label={label || t('ispa.qr-code.label', 'QR code')} viewBox={`0 0 ${code.size} ${code.size}`} shapeRendering="crispEdges" className={parts.code}>
            <path d={code.d} fill="currentColor" />
          </svg>
        ) : (
          <div className={parts.error} data-part="error">
            {t('ispa.qr-code.error', 'This text is too long for a QR code')}
          </div>
        )}
        {code && icon && <img src={icon} alt="" className={parts.icon} data-part="icon" />}
      </div>
      {download && code && (
        <button type="button" className={parts.download} data-part="download" onClick={save}>
          {t('ispa.qr-code.download', 'Download')}
        </button>
      )}
    </div>
  )
}
