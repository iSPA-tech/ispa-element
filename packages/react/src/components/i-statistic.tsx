/*
 * What it does: A number with a title, formatted for the locale, with an optional prefix and suffix.
 * Needs: @ispa-tech/element-css/statistic.css and count.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.io/components/statistic
 */
import { bemClasses, statisticRecipe } from '@ispa-tech/element-core'
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'
import { cx } from '../config'
import { ICount } from './i-count'

export interface IStatisticProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'prefix' | 'children'> {
  /** Caption over the value. */
  title?: ReactNode
  /** A number is formatted for the locale; any other text is shown as it is. */
  value?: number | string | null
  /** Number of decimals. Left out, the value keeps the decimals it has (three at most). */
  precision?: number
  prefix?: ReactNode
  suffix?: ReactNode
  /** Style of the value. */
  valueStyle?: CSSProperties
  /** BCP 47 locale for the number. */
  locale?: string
}

export function IStatistic({ title, value = 0, precision, prefix, suffix, valueStyle, locale, className, ...rest }: IStatisticProps) {
  const { root, parts } = bemClasses(statisticRecipe)
  const n = value === null || value === '' ? NaN : Number(value)
  const format = precision === undefined ? undefined : { minimumFractionDigits: precision, maximumFractionDigits: precision }

  return (
    <div {...rest} className={cx(root, className)}>
      {title ? (
        <div className={parts.title} data-part="title">
          {title}
        </div>
      ) : null}
      <div className={parts.value} style={valueStyle} data-part="value">
        {prefix ? (
          <span className={parts.prefix} data-part="prefix">
            {prefix}
          </span>
        ) : null}
        {/* Counts to a new value when it changes; never on first render, and not under reduced motion. */}
        {Number.isFinite(n) ? <ICount value={n} format={format} locale={locale} /> : <span className={parts.text}>{value}</span>}
        {suffix ? (
          <span className={parts.suffix} data-part="suffix">
            {suffix}
          </span>
        ) : null}
      </div>
    </div>
  )
}
