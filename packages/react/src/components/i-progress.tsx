'use client'

/*
 * What it does: How far a task has come, as a line or a ring, with the percentage beside it.
 * Needs: @ispa-tech/element-css/progress.css (line) or progress-ring.css (circle), and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/progress
 */
import { bemClasses, progressRecipe, progressRingRecipe } from '@ispa-tech/element-core'
import type { CSSProperties, HTMLAttributes } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  percent?: number
  /** `line` or `circle`. */
  type?: string
  /** `normal`, `success` or `exception`. */
  status?: string
  /** Show the percentage. */
  showInfo?: boolean
  /** `default` or `small`. */
  size?: string
  /** `primary`, `success`, `warning`, `danger` or `info`; anything else is ignored. */
  strokeColor?: string
}

// The circle is drawn on a 100 by 100 view box: radius 46 leaves room for the 8px stroke.
const RADIUS = 46
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function IProgress({ percent = 0, type, status, showInfo = true, size, strokeColor = '', className, ...rest }: IProgressProps) {
  const { t } = useIspaConfig()
  const value = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0))
  const tone = Object.hasOwn(progressRecipe.variants.tone!, strokeColor)
    ? strokeColor
    : status === 'exception'
      ? 'danger'
      : status === 'success' || value >= 100
        ? 'success'
        : 'primary'
  const circle = type === 'circle'
  const { root, parts } = bemClasses(circle ? progressRingRecipe : progressRecipe, { tone, size })
  const bar = {
    role: 'progressbar',
    'aria-valuenow': Math.round(value),
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    // A page names the bar with aria-label; without one, the string does.
    'aria-label': rest['aria-labelledby'] ? undefined : t('ispa.progress.label', 'Progress'),
    ...rest,
    className: cx(root, className),
  }
  const info = showInfo && (
    <span className={parts.info} data-part="info">
      {`${Math.round(value)}%`}
    </span>
  )

  return circle ? (
    <div {...bar}>
      <svg className={parts.svg} viewBox="0 0 100 100" aria-hidden="true">
        <circle className={parts.track} cx="50" cy="50" r={RADIUS} strokeWidth="8" data-part="track" />
        <circle
          className={parts.bar}
          cx="50"
          cy="50"
          r={RADIUS}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          style={{ strokeDashoffset: CIRCUMFERENCE * (1 - value / 100) }}
          data-part="bar"
        />
      </svg>
      {info}
    </div>
  ) : (
    <div {...bar}>
      <div className={parts.track} data-part="track">
        <div className={parts.bar} style={{ '--gap': `${100 - value}%` } as CSSProperties} data-part="bar" />
      </div>
      {info}
    </div>
  )
}
