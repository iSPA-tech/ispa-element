<!--
  What it does: The average score, the number of reviews and a bar for each star level, optionally acting as a filter.
  How to use it: props average, count, distribution, max, filterable, modelValue, jsonLd, itemReviewed, locale; slots none; events update:modelValue.
  Footprint: fluid, min-width 240px, height about 200px: the average, the stars, then five rows of 24px.
  Needs: rate.
  Docs: https://element.ispa.tech/components/rating-summary
-->
<script setup lang="ts">
import { ratingSummaryRecipe, recipeClasses } from '@ispa-tech/element-core'
import { computed, ref, watch } from 'vue'
import { useIspaConfig } from '../config'
import IRate from './i-rate.vue'

defineOptions({ name: 'IRatingSummary' })

const props = defineProps({
  /** The average score. */
  average: { type: Number, default: 0 },
  /** The number of reviews. */
  count: { type: Number, default: 0 },
  /** Review counts by star: `{ 5: 120, 4: 40, 3: 9, 2: 2, 1: 1 }`. A missing level counts as 0. */
  distribution: { type: Object as () => Record<string | number, number>, default: () => ({}) },
  /** The best score; sets the number of stars. */
  max: { type: Number, default: 5 },
  /** Turn the rows into buttons that pick a star level. */
  filterable: { type: Boolean, default: false },
  /** The star level picked as a filter, or `null`. Works with `v-model`. */
  modelValue: { type: Number, default: null },
  /** Write `AggregateRating` structured data (needs `itemReviewed` and a count above 0). */
  jsonLd: { type: Boolean, default: false },
  itemReviewed: { type: Object as () => { name?: string; type?: string } | null, default: null },
  /** BCP 47 locale for the numbers; empty takes the app locale. */
  locale: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'update:modelValue', star: number | null): void }>()

const config = useIspaConfig()
const text = (key: string, fallback: string, vars: Record<string, string> = {}) =>
  Object.entries(vars).reduce((out, [name, value]) => out.replace(`{${name}}`, value), config.t(`ispa.rating-summary.${key}`, fallback))

const selected = ref<number | null>(props.modelValue)
watch(() => props.modelValue, (value) => (selected.value = value))

// A count from an API can be numeric text.
const finite = (n: unknown) => (Number.isFinite(Number(n)) ? Number(n) : 0)
const total = computed(() => Math.max(0, finite(props.count)))
const best = computed(() => Math.max(1, finite(props.max) || 5))
const average = computed(() => Math.min(best.value, Math.max(0, finite(props.average))))
const tag = computed(() => props.locale || config.locale())
const fmt = (n: number, digits?: number) =>
  new Intl.NumberFormat(tag.value, digits === undefined ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n)

const rows = computed(() =>
  // One row for each star of `max`; the cap keeps a score out of 1000 from drawing 1000 rows.
  Array.from({ length: Math.min(100, Math.floor(best.value)) }, (_, i) => Math.floor(Math.min(100, best.value)) - i).map((star) => {
    const n = Math.max(0, finite(props.distribution?.[star]))
    const share = total.value > 0 ? Math.min(1, Math.max(0, n / total.value)) : 0
    return { star, n, pct: Math.round(share * 10000) / 10000 }
  }),
)

const classes = computed(() => recipeClasses(ratingSummaryRecipe, { filterable: props.filterable }))

function pick(star: number) {
  selected.value = selected.value === star ? null : star
  emit('update:modelValue', selected.value)
}

// `<` is escaped so no name can close the script element.
const json = computed(() => {
  if (!props.jsonLd || !props.itemReviewed?.name || total.value <= 0) return ''
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': props.itemReviewed.type || 'Product',
    name: props.itemReviewed.name,
    aggregateRating: { '@type': 'AggregateRating', ratingValue: Math.round(average.value * 10) / 10, reviewCount: total.value, bestRating: best.value, worstRating: 1 },
  }).replace(/</g, '\\u003c')
})
</script>

<template>
  <div class="i-rating-summary" :class="classes.root">
    <div :class="classes.parts.head">
      <p v-if="total > 0" :class="classes.parts.average" data-part="average">{{ fmt(average, 1) }}</p>
      <div :class="classes.parts.side">
        <div data-part="stars" class="[&_[data-star]>span]:text-amber-600 dark:[&_[data-star]>span]:text-amber-400"><IRate :model-value="total > 0 ? average : 0" :count="best" :allow-half="true" disabled /></div>
        <p v-if="total > 0" :class="classes.parts.count" data-part="count">{{ total === 1 ? text('review', '{count} review', { count: fmt(total) }) : text('reviews', '{count} reviews', { count: fmt(total) }) }}</p>
        <p v-else :class="classes.parts.empty" data-part="empty">{{ text('empty', 'No reviews yet') }}</p>
      </div>
    </div>
    <ul v-if="total > 0" :class="classes.parts.rows">
      <li v-for="row in rows" :key="row.star" :class="classes.parts.item || undefined">
        <component
          :is="filterable ? 'button' : 'div'"
          :type="filterable ? 'button' : undefined"
          :aria-pressed="filterable ? String(selected === row.star) : undefined"
          :class="classes.parts.row"
          data-part="row"
          @click="filterable ? pick(row.star) : undefined"
        >
          <span :class="classes.parts.label" data-part="label">
            {{ row.star === 1 ? text('star', '{n} star', { n: fmt(row.star) }) : text('stars', '{n} stars', { n: fmt(row.star) }) }}
            <svg v-if="filterable && selected === row.star" :class="classes.parts.check" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="check"><path fill-rule="evenodd" clip-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" /></svg>
          </span>
          <span :class="classes.parts.track" data-part="track" aria-hidden="true">
            <span :class="classes.parts.fill" :style="{ '--pct': String(row.pct) }" data-part="fill" />
          </span>
          <span :class="classes.parts['row-count']" data-part="row-count">{{ fmt(row.n) }}</span>
        </component>
      </li>
    </ul>
    <component :is="'script'" v-if="json" type="application/ld+json" v-html="json" />
  </div>
</template>
