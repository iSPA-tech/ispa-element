'use client'

/*
 * What it does: Dashboard figure with a label, a value with a muted unit, and an optional trend pill, meter, badge and chart.
 * Needs: @ispa-tech/element-css/stat-tile.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/stat-tile
 */
import {
  bemClasses, createCounter, formatStat, recipeValue, safeHref, splitStatUnit, statDelta, statDeltaText, statTileRecipe, watchExpressiveMotion, type Counter,
} from '@ispa-tech/element-core'
import { useContext, useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { StatStripContext } from './i-stat-strip'

export interface IStatTileProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onClick'> {
  /** Caption, sentence case, up to two lines. */
  label?: string
  /** Small text under the value. */
  description?: ReactNode
  /** Main figure. Non-numeric text renders as it is. */
  value?: number | string | null
  /** Change in percent; wins over `previous`. */
  delta?: number | null
  /** Previous-period value; without `delta` the change is derived from it when it is above 0. */
  previous?: number | null
  /** "Lower is better": an increase gets the bad pill. */
  reverse?: boolean
  format?: 'number' | 'currency' | 'percent'
  /** Most decimals shown for a plain number. */
  fractionDigits?: number
  /** ISO 4217 code used when `format` is `currency`. */
  currency?: string
  /** Compact values from one million up; the full value stays in the title attribute. */
  compact?: boolean
  /** Small muted text after the value. */
  suffix?: string
  /** Fill of a thin meter under the value, 0-100. */
  meter?: number | null
  /** Short status chip under the value, coloured by `tone`. */
  badge?: string
  /** `default`, `success`, `warning`, `danger` or `info`; anything else renders as `default`. */
  tone?: string
  /** `success`, `warning` or `danger` colours the value itself; a zero keeps the ink colour. */
  valueTone?: string
  /** A block in place of the value. */
  loading?: boolean
  /** Makes the tile a link. */
  href?: string
  /** Without `href`, makes the tile a button. */
  onClick?: (event: MouseEvent<HTMLElement>) => void
  /** Drawn under the value, such as a small chart. */
  chart?: ReactNode
  /** BCP 47 locale for the numbers. */
  locale?: string
}

const ARROW_UP = 'M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z'
const ARROW_DOWN = 'M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z'

export function IStatTile({
  label = '', description, value = 0, delta = null, previous = null, reverse, format = 'number', fractionDigits = 0, currency = 'VND', compact = true,
  suffix, meter = null, badge, tone, valueTone, loading, href, onClick, chart, locale: ownLocale, className, ...rest
}: IStatTileProps) {
  const strip = useContext(StatStripContext)
  const locale = ownLocale ?? strip?.locale ?? 'en-US'
  const n = value === null || value === '' ? NaN : Number(value)
  const numeric = Number.isNaN(n) ? null : n
  const amount = Number.isFinite(numeric) ? numeric : null

  const root = useRef<HTMLElement>(null)
  const valueEl = useRef<HTMLSpanElement>(null)
  const [state, setState] = useState<{ shown: number | null; animating: boolean }>({ shown: amount, animating: false })
  // The counter outlives renders and reads the newest value through this.
  const latest = useRef(amount)
  const before = useRef(amount)
  const counter = useRef<Counter | null>(null)
  useLayoutEffect(() => {
    latest.current = amount
    counter.current ??= createCounter({
      value: () => latest.current,
      element: () => root.current,
      duration: () => 'slow',
      // The value is not there while the skeleton shows, so nothing counts then.
      enabled: () => !!valueEl.current,
      onChange: (shown, animating) => setState({ shown, animating }),
    })
  })
  useLayoutEffect(() => {
    if (Object.is(before.current, amount)) return
    counter.current!.change(amount, before.current)
    before.current = amount
  }, [amount])
  useLayoutEffect(() => () => counter.current!.stop(), [])
  // Under the expressive layer the figure counts up once when the tile first scrolls into view.
  useEffect(() => watchExpressiveMotion(() => root.current, (on) => on && counter.current!.intro()), [])

  const text = (of: number | null, short: boolean) => (of === null ? String(value ?? '-') : formatStat(of, { locale, format, fractionDigits, currency }, short))
  const finalText = text(numeric, compact)
  const fullText = text(numeric, false)
  const { main, unit, before: unitFirst } = splitStatUnit(state.animating && state.shown !== null ? text(state.shown, compact) : finalText)
  const hidden = state.animating || undefined

  const change = statDelta(numeric, delta, previous)
  const kind = !change ? 'delta-flat' : (reverse ? change < 0 : change > 0) ? 'delta-up' : 'delta-down'
  const percent = typeof meter === 'number' && Number.isFinite(meter) ? Math.min(100, Math.max(0, meter)) : null
  const link = safeHref(href)
  const Tag: 'a' | 'button' | 'div' = link ? 'a' : onClick ? 'button' : 'div'
  const picked = recipeValue(statTileRecipe, 'tone', tone)
  const { root: block, parts } = bemClasses(statTileRecipe, {
    frame: strip ? 'cell' : 'card',
    element: link ? 'link' : onClick ? 'button' : 'static',
    tone: picked,
    value: numeric !== 0 && valueTone ? `value-${valueTone}` : 'ink',
    delta: kind,
    span: strip?.span,
    'reset-link': Tag === 'a',
    'reset-button': Tag === 'button',
    flat: !strip,
  })

  return (
    <Tag
      {...rest}
      ref={root as never}
      href={link}
      type={Tag === 'button' ? 'button' : undefined}
      onClick={onClick}
      className={cx(block, className)}
      data-tone={picked}
    >
      <div className={parts.head}>
        {/* Only for a figure that needs someone; a zero count is never a warning. */}
        {numeric !== 0 && (picked === 'warning' || picked === 'danger') && <span className={parts.dot} data-part="dot" />}
        <span className={parts.label} title={label}>
          {label}
        </span>
      </div>
      {loading ? (
        <div className={parts.skeleton} data-part="skeleton" aria-busy="true">
          <div className={parts['skeleton-block']} />
        </div>
      ) : (
        <>
          <div className={parts.row}>
            {/* While a count runs, the visible parts are hidden from assistive technology and the last span holds the final text. */}
            <span ref={valueEl} className={parts.value} title={finalText === fullText ? undefined : fullText} data-part="value">
              {unit && unitFirst && (
                <span className={parts['unit-before']} aria-hidden={hidden}>
                  {unit}
                </span>
              )}
              <span className={parts.figure} aria-hidden={hidden}>
                {main}
              </span>
              {unit && !unitFirst && (
                <span className={parts.unit} aria-hidden={hidden}>
                  {unit}
                </span>
              )}
              {state.animating && (
                <span className={parts.final} data-part="value-final">
                  {finalText}
                </span>
              )}
            </span>
            {suffix && (
              <span className={parts.suffix} data-part="suffix">
                {suffix}
              </span>
            )}
            {change !== null && (
              <span className={parts.delta} data-part="delta">
                {change !== 0 && (
                  <svg className={parts['delta-icon']} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d={change > 0 ? ARROW_UP : ARROW_DOWN} />
                  </svg>
                )}
                {statDeltaText(change, locale)}
              </span>
            )}
          </div>
          {chart}
          {percent !== null && (
            <div className={parts.meter} data-part="meter">
              <span className={parts.fill} style={{ width: `${percent}%` }} />
            </div>
          )}
          {badge && (
            <span className={parts.badge} data-part="badge">
              {badge}
            </span>
          )}
        </>
      )}
      {description ? (
        <div className={parts.description} data-part="description">
          {description}
        </div>
      ) : null}
    </Tag>
  )
}
