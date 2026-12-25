'use client'

/*
 * What it does: Round or square picture of a person or an account, with a text or icon in its place when there is no picture.
 * Needs: @ispa-tech/element-css/avatar.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/avatar
 */
import { avatarRecipe, bemClasses } from '@ispa-tech/element-core'
import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type SyntheticEvent } from 'react'
import { cx } from '../cx'

export interface IAvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onError'> {
  src?: string
  alt?: string
  /** `small`, `default`, `large` or a number of pixels. */
  size?: string | number
  /** `circle` or `square`. */
  shape?: string
  /** The picture failed to load. */
  onError?: (event: SyntheticEvent<HTMLImageElement>) => void
}

export function IAvatar({ src = '', alt = '', size = 'default', shape, onError, className, style, children, ...rest }: IAvatarProps) {
  // A picture that fails to load gives way to the children; a new `src` tries again.
  const [picture, setPicture] = useState({ src, failed: false })
  if (picture.src !== src) setPicture({ src, failed: false })
  const showImage = src !== '' && !(picture.failed && picture.src === src)

  // A picture that failed before the page was hydrated has fired its `error` already; fire it again for the listener.
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (image.current?.complete && !image.current.naturalWidth) image.current.dispatchEvent(new Event('error'))
  }, [])

  // `size="72"` in markup is a string.
  const pixels = size !== '' && Number.isFinite(Number(size)) ? Math.trunc(Number(size)) : null
  const { root, parts } = bemClasses(avatarRecipe, { size: pixels !== null ? 'pixels' : size === 'pixels' ? undefined : String(size), shape })
  // A number of pixels is data, so it goes in as a custom property that the compiled rule reads.
  const sizeStyle = pixels !== null ? ({ '--avatar-size': `${pixels}px`, '--avatar-font': `${Math.round(pixels / 2)}px` } as CSSProperties) : undefined

  return (
    <span {...rest} className={cx(root, className)} style={{ ...sizeStyle, ...style }} data-shape={shape === 'square' ? 'square' : 'circle'}>
      {showImage ? (
        <img
          ref={image}
          className={parts.image}
          src={src}
          alt={alt}
          data-part="image"
          onError={(event) => {
            setPicture({ src, failed: true })
            onError?.(event)
          }}
        />
      ) : (
        <span className={parts.fallback} role={alt ? 'img' : undefined} aria-label={alt || undefined} data-part="fallback">
          {children ?? (
            <svg className={parts.icon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-7 7c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5v.5H3V17z" />
            </svg>
          )}
        </span>
      )}
    </span>
  )
}
