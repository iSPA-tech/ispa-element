'use client'

/*
 * What it does: Loading ring, alone or over a block of content that is being loaded.
 * Needs: @ispa-tech/element-css/spin.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/spin
 */
import { bemClasses, spinRecipe } from '@ispa-tech/element-core'
import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface ISpinProps extends HTMLAttributes<HTMLElement> {
  /** True when left out. */
  spinning?: boolean
  /** Text under the ring. */
  tip?: ReactNode
  /** `small`, `default` or `large`. */
  size?: string
  /** Replaces the ring. */
  indicator?: ReactNode
  /** The content the ring stands over. Left out, the ring stands alone. */
  children?: ReactNode
}

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function ISpin({ spinning = true, tip, size, indicator, className, children, ...rest }: ISpinProps) {
  const { t } = useIspaConfig()
  const around = children !== undefined
  const { root, parts } = bemClasses(spinRecipe, { size, layout: around ? 'around' : 'alone', spinning })

  const content = useRef<HTMLDivElement>(null)
  // Inert content loses the focus: remember what had it and give it back, unless the person has moved on.
  const hadFocus = useRef<HTMLElement | null>(null)
  useBrowserLayoutEffect(() => {
    const box = content.current
    if (!box) return
    const active = document.activeElement
    if (spinning && active instanceof HTMLElement && box.contains(active)) hadFocus.current = active
    // Set by hand: React 18 and 19 read a boolean `inert` differently.
    box.toggleAttribute('inert', spinning)
    if (spinning) return
    const back = hadFocus.current
    hadFocus.current = null
    if (back?.isConnected && (!document.activeElement || document.activeElement === document.body)) back.focus({ preventScroll: true })
  }, [spinning, around])

  const ring = (
    <>
      {indicator ?? <span className={parts.indicator} aria-hidden="true" data-part="indicator" />}
      {tip ? (
        <span className={parts.tip} data-part="tip">
          {tip}
        </span>
      ) : (
        <span className={parts.label}>{t('ispa.spin.loading', 'Loading')}</span>
      )}
    </>
  )

  if (!around)
    return spinning ? (
      <span role="status" {...rest} className={cx('i-spin', root, className)}>
        {ring}
      </span>
    ) : null

  return (
    <div {...rest} className={cx('i-spin', root, className)}>
      <div ref={content} className={parts.content} aria-busy={spinning || undefined} data-part="content">
        {children}
      </div>
      {spinning && (
        <div className={parts.overlay} role="status" data-part="overlay">
          {ring}
        </div>
      )}
    </div>
  )
}
