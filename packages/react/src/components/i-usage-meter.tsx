'use client'

/*
 * What it does: One bar split into labelled parts that shows how much of a limit is used, with a legend and a plain-words warning when the limit is near or reached.
 * Needs: @ispa-tech/element-css/usage-meter.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/usage-meter
 */
import { bemClasses, usageMeterRecipe } from '@ispa-tech/element-core'
import { useId, type HTMLAttributes } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IUsageMeterSegment {
  label: string
  value: number
  /** `primary`, `info`, `success`, `warning`, `danger` or `neutral`. Another value, or none, takes the colour of the meter: primary, or warning and danger near and past the limit. */
  color?: string
}

export interface IUsageMeterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The parts of the bar. */
  segments?: IUsageMeterSegment[]
  /** The limit. */
  max?: number
  /** Written after the numbers, for example `GB`. */
  unit?: string
  /** The share of `max` from which the meter warns, 0 to 1. */
  warnAt?: number
  /** The name of the meter. */
  label?: string
  /** BCP 47 locale for the numbers. */
  locale?: string
}

const number = (n: unknown) => {
  const value = typeof n === 'string' && n.trim() !== '' ? Number(n) : n
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export function IUsageMeter({ segments = [], max = 100, unit = '', warnAt = 0.8, label, locale = 'en-US', className, ...rest }: IUsageMeterProps) {
  const { t } = useIspaConfig()
  const id = useId()
  const list = (Array.isArray(segments) ? segments : [])
    .filter((s) => s && typeof s === 'object')
    .map((s) => ({ label: String(s.label ?? ''), value: Math.max(0, number(s.value)), color: s.color && Object.hasOwn(usageMeterRecipe.variants.color!, s.color) ? s.color : undefined }))
  const total = list.reduce((sum, part) => sum + part.value, 0)
  const limit = Math.max(0, number(max))
  const threshold = typeof warnAt === 'number' && Number.isFinite(warnAt) ? Math.min(1, Math.max(0, warnAt)) : 0.8
  // Past the limit (or with no limit) the shares are taken from the total, so the bar never runs past 100%.
  const base = Math.max(limit, total)
  const state = total <= 0 ? 'normal' : limit <= 0 || total >= limit ? 'danger' : total / limit >= threshold ? 'warning' : 'normal'
  const fallbackColor = state === 'normal' ? 'primary' : state

  const fmt = (n: number) => `${new Intl.NumberFormat(locale).format(n)}${unit ? ` ${unit}` : ''}`
  const used = t('ispa.usage-meter.used', '{used} of {max} used').replace('{used}', fmt(total)).replace('{max}', fmt(limit))
  const note = state === 'danger' ? t('ispa.usage-meter.full', 'Limit reached') : state === 'warning' ? t('ispa.usage-meter.warning', 'Almost at the limit') : ''
  const { root, parts } = bemClasses(usageMeterRecipe, { color: false, state: state === 'danger' ? 'over' : state === 'warning' ? 'near' : 'normal' })
  const bars = list.map((part) => ({
    ...part,
    width: `${base > 0 ? Math.round((part.value / base) * 10000) / 100 : 0}%`,
    classes: bemClasses(usageMeterRecipe, { color: part.color ?? fallbackColor, state: false }).parts,
  }))
  const titleId = `${id}-title`
  const usedId = `${id}-used`

  return (
    <div {...rest} className={cx(root, className)} data-state={state}>
      <div className={parts.header}>
        {label && (
          <span id={titleId} className={parts.label} data-part="label">
            {label}
          </span>
        )}
        <span id={usedId} className={parts.used} data-part="used">
          {used}
        </span>
      </div>
      <div
        className={parts.track}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(total, limit)}
        aria-valuetext={note ? `${used}. ${note}` : used}
        aria-labelledby={label ? titleId : usedId}
        data-part="track"
      >
        {bars.map((bar, index) => (
          <span key={index} className={bar.classes.segment} style={{ width: bar.width }} data-part="segment" />
        ))}
      </div>
      {bars.length > 0 && (
        <ul className={parts.legend} data-part="legend">
          {bars.map((bar, index) => (
            <li key={index} className={parts['legend-item']} data-part="legend-item">
              <span className={bar.classes.swatch} data-part="swatch" aria-hidden="true" />
              <span className={parts['legend-label']} data-part="legend-label">
                {bar.label}
              </span>
              <span className={parts['legend-value']} data-part="legend-value">
                {fmt(bar.value)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {note && (
        <p className={parts.status} data-part="status">
          <svg className={parts['status-icon']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="status-icon">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d={
                state === 'danger'
                  ? 'M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z'
                  : 'M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z'
              }
            />
          </svg>
          <span className={parts.note}>{note}</span>
        </p>
      )}
    </div>
  )
}
