'use client'

/*
 * What it does: The average score, the number of reviews and a bar for each star level, optionally acting as a filter.
 * Needs: @ispa-tech/element-css/rating-summary.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/rating-summary
 */
import { bemClasses, ratingSummaryRecipe } from '@ispa-tech/element-core'
import { useState, type CSSProperties, type HTMLAttributes } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IRatingSummaryProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> {
  /** The average score. */
  average?: number
  /** The number of reviews. */
  count?: number
  /** Review counts by star: `{ 5: 120, 4: 40 }`. A missing level counts as 0. */
  distribution?: Record<string | number, number>
  /** The best score; sets the number of stars. */
  max?: number
  /** Turn the rows into buttons that pick a star level. */
  filterable?: boolean
  /** The star level picked as a filter, or `null`. Left out, the component keeps the choice itself. */
  value?: number | null
  onChange?: (star: number | null) => void
  /** Write `AggregateRating` structured data (needs `itemReviewed` and a count above 0). */
  jsonLd?: boolean
  itemReviewed?: { name?: string; type?: string } | null
  /** BCP 47 locale for the numbers. */
  locale?: string
}

const STAR = 'M10 1.5l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.9 4.7 17.9l1.2-6L1.4 7.8l6-.7z'

// A count from an API can be numeric text.
const finite = (n: unknown) => (Number.isFinite(Number(n)) ? Number(n) : 0)

export function IRatingSummary(props: IRatingSummaryProps) {
  const { average = 0, count = 0, distribution, max = 5, filterable, value, onChange, jsonLd, itemReviewed, locale = 'en-US', className, ...rest } = props
  const { t } = useIspaConfig()
  const [own, setOwn] = useState<number | null>(null)
  const selected = value === undefined ? own : value

  const total = Math.max(0, finite(count))
  const best = Math.max(1, finite(max) || 5)
  const score = Math.min(best, Math.max(0, finite(average)))
  const fmt = (n: number, digits?: number) =>
    new Intl.NumberFormat(locale, digits === undefined ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n)
  const rows = [5, 4, 3, 2, 1].map((star) => {
    const n = Math.max(0, finite(distribution?.[star]))
    const share = total > 0 ? Math.min(1, Math.max(0, n / total)) : 0
    return { star, n, pct: Math.round(share * 10000) / 10000 }
  })

  function pick(star: number) {
    const next = selected === star ? null : star
    setOwn(next)
    onChange?.(next)
  }

  // `<` is escaped so no name can close the script element.
  const json =
    jsonLd && itemReviewed?.name && total > 0
      ? JSON.stringify({
          '@context': 'https://schema.org',
          '@type': itemReviewed.type || 'Product',
          name: itemReviewed.name,
          aggregateRating: { '@type': 'AggregateRating', ratingValue: Math.round(score * 10) / 10, reviewCount: total, bestRating: best, worstRating: 1 },
        }).replace(/</g, '\\u003c')
      : ''

  const { root, parts } = bemClasses(ratingSummaryRecipe, { filterable })
  const Row = filterable ? 'button' : 'div'

  return (
    <div {...rest} className={cx(root, className)}>
      <div className={parts.head}>
        <p className={parts.average} data-part="average">
          {fmt(score, 1)}
        </p>
        <div className={parts.side}>
          <div data-part="stars">
            <span className={parts.stars} role="img" aria-label={t('ispa.rate.value', '{value} of {count} stars').replace('{value}', String(score)).replace('{count}', String(best))}>
              {Array.from({ length: Math.floor(best) }, (_, i) => {
                const fill = score >= i + 1 ? 'full' : score >= i + 0.5 ? 'half' : 'none'
                return (
                  <span key={i} className={parts.star} data-star={i + 1} data-fill={fill}>
                    <svg className={parts['star-back']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path d={STAR} />
                    </svg>
                    <span className={parts['star-fill']} style={{ width: fill === 'full' ? '100%' : fill === 'half' ? '50%' : 0 }} aria-hidden="true">
                      <svg className={parts['star-front']} viewBox="0 0 20 20" fill="currentColor">
                        <path d={STAR} />
                      </svg>
                    </span>
                  </span>
                )
              })}
            </span>
          </div>
          <p className={parts.count} data-part="count">
            {(total === 1 ? t('ispa.rating-summary.review', '{count} review') : t('ispa.rating-summary.reviews', '{count} reviews')).replace('{count}', fmt(total))}
          </p>
        </div>
      </div>
      <ul className={parts.rows}>
        {rows.map((row) => (
          <li key={row.star} className={parts.item}>
            <Row
              type={filterable ? 'button' : undefined}
              aria-pressed={filterable ? selected === row.star : undefined}
              className={parts.row}
              data-part="row"
              onClick={filterable ? () => pick(row.star) : undefined}
            >
              <span className={parts.label} data-part="label">
                {(row.star === 1 ? t('ispa.rating-summary.star', '{n} star') : t('ispa.rating-summary.stars', '{n} stars')).replace('{n}', fmt(row.star))}
              </span>
              <span className={parts.track} data-part="track" aria-hidden="true">
                <span className={parts.fill} style={{ '--pct': String(row.pct) } as CSSProperties} data-part="fill" />
              </span>
              <span className={parts['row-count']} data-part="row-count">
                {fmt(row.n)}
              </span>
            </Row>
          </li>
        ))}
      </ul>
      {json && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />}
    </div>
  )
}
