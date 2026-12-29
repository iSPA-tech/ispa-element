<!--
  What it does: The average score of reviews, with a bar for each number of stars that can pick a filter.
  Docs: https://element.ispa.tech/components/rating-summary
-->
<script lang="ts">
  import '../base.ts'
  import '@ispa-tech/element-css/rating-summary.css'
  import { bemClasses, ratingSummaryRecipe } from '@ispa-tech/element-core'
  import type { HTMLAttributes } from 'svelte/elements'
  import { getTexts } from '../texts.ts'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'onchange' | 'children'> {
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
    /** The star level picked as a filter, or `null`. */
    value?: number | null
    onchange?: (star: number | null) => void
    /** Write `AggregateRating` structured data (needs `itemReviewed` and a count above 0). */
    jsonLd?: boolean
    itemReviewed?: { name?: string; type?: string } | null
    /** BCP 47 locale for the numbers. */
    locale?: string
  }
  const STAR = 'M10 1.5l2.6 5.6 6 .7-4.5 4.1 1.2 6L10 14.9 4.7 17.9l1.2-6L1.4 7.8l6-.7z'
  let { average = 0, count = 0, distribution, max = 5, filterable, value = $bindable(null), onchange, jsonLd, itemReviewed, locale = 'en-US', class: className, ...rest }: Props = $props()
  const text = getTexts()
  // A count from an API can be numeric text.
  const finite = (n: unknown) => (Number.isFinite(Number(n)) ? Number(n) : 0)
  const total = $derived(Math.max(0, finite(count)))
  const best = $derived(Math.max(1, finite(max) || 5))
  const score = $derived(Math.min(best, Math.max(0, finite(average))))
  const fmt = (n: number, digits?: number) => new Intl.NumberFormat(locale, digits === undefined ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n)
  const rows = $derived(
    [5, 4, 3, 2, 1].map((star) => {
      const n = Math.max(0, finite(distribution?.[star]))
      const share = total > 0 ? Math.min(1, Math.max(0, n / total)) : 0
      return { star, n, pct: Math.round(share * 10000) / 10000 }
    }),
  )
  // `<` is escaped so no name can close the script element.
  const json = $derived(
    jsonLd && itemReviewed?.name && total > 0
      ? JSON.stringify({
          '@context': 'https://schema.org',
          '@type': itemReviewed.type || 'Product',
          name: itemReviewed.name,
          aggregateRating: { '@type': 'AggregateRating', ratingValue: Math.round(score * 10) / 10, reviewCount: total, bestRating: best, worstRating: 1 },
        }).replace(/</g, '\\u003c')
      : '',
  )
  const look = $derived(bemClasses(ratingSummaryRecipe, { filterable }))
  const parts = $derived(look.parts)

  function pick(star: number) {
    value = value === star ? null : star
    onchange?.(value)
  }
</script>

<div {...rest} class={[look.root, className]}>
  <div class={parts.head}>
    <p class={parts.average}>{fmt(score, 1)}</p>
    <div class={parts.side}>
      <div>
        <span class={parts.stars} role="img" aria-label={text('ispa.rate.value', '{value} of {count} stars').replace('{value}', String(score)).replace('{count}', String(best))}>
          {#each { length: Math.floor(best) }, i}
            <span class={parts.star}>
              <svg class={parts['star-back']} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d={STAR} /></svg>
              <span class={parts['star-fill']} style={`width: ${score >= i + 1 ? '100%' : score >= i + 0.5 ? '50%' : '0px'}`} aria-hidden="true">
                <svg class={parts['star-front']} viewBox="0 0 20 20" fill="currentColor"><path d={STAR} /></svg>
              </span>
            </span>
          {/each}
        </span>
      </div>
      <p class={parts.count}>{(total === 1 ? text('ispa.rating-summary.review', '{count} review') : text('ispa.rating-summary.reviews', '{count} reviews')).replace('{count}', fmt(total))}</p>
    </div>
  </div>
  <ul class={parts.rows}>
    {#each rows as row (row.star)}
      <li class={parts.item}>
        <svelte:element
          this={filterable ? 'button' : 'div'}
          {...filterable ? { type: 'button', 'aria-pressed': value === row.star ? 'true' : 'false', onclick: () => pick(row.star) } : {}}
          class={parts.row}
        >
          <span class={parts.label}>{(row.star === 1 ? text('ispa.rating-summary.star', '{n} star') : text('ispa.rating-summary.stars', '{n} stars')).replace('{n}', fmt(row.star))}</span>
          <span class={parts.track} aria-hidden="true"><span class={parts.fill} style={`--pct: ${row.pct}`}></span></span>
          <span class={parts['row-count']}>{fmt(row.n)}</span>
        </svelte:element>
      </li>
    {/each}
  </ul>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {#if json}{@html `<script type="application/ld+json">${json}</` + 'script>'}{/if}
</div>
