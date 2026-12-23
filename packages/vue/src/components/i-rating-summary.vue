<!--
  What it does: The average score, the number of reviews and a bar for each star level, optionally acting as a filter.
  How to use it: props average, count, distribution, max, filterable, modelValue, jsonLd, itemReviewed, locale; slots none; events update:modelValue.
  Footprint: fluid, min-width 240px, height about 200px: the average, the stars, then five rows of 24px.
  Needs: rate.
  Docs: https://element.ispa.io/components/rating-summary
-->
<script setup lang="ts">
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
  [5, 4, 3, 2, 1].map((star) => {
    const n = Math.max(0, finite(props.distribution?.[star]))
    const share = total.value > 0 ? Math.min(1, Math.max(0, n / total.value)) : 0
    return { star, n, pct: Math.round(share * 10000) / 10000 }
  }),
)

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
  <div class="i-rating-summary grid min-w-60 gap-4 text-ink">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <p class="m-0 text-4xl font-semibold tabular-nums" data-part="average">{{ fmt(average, 1) }}</p>
      <div class="grid gap-1">
        <div data-part="stars"><IRate :model-value="average" :count="best" :allow-half="true" disabled /></div>
        <p class="m-0 text-sm text-ink-muted" data-part="count">{{ text('reviews', '{count} reviews', { count: fmt(total) }) }}</p>
      </div>
    </div>
    <ul class="m-0 grid list-none gap-1 p-0">
      <li v-for="row in rows" :key="row.star">
        <component
          :is="filterable ? 'button' : 'div'"
          :type="filterable ? 'button' : undefined"
          :aria-pressed="filterable ? String(selected === row.star) : undefined"
          class="grid w-full grid-cols-[4.5rem_minmax(0,1fr)_3rem] items-center gap-3 rounded-md px-1 py-0.5 text-start text-sm"
          :class="filterable ? 'cursor-pointer hover:bg-surface-hover aria-pressed:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus' : ''"
          data-part="row"
          @click="filterable ? pick(row.star) : undefined"
        >
          <span class="text-ink-muted" data-part="label">{{ text('stars', '{n} stars', { n: fmt(row.star) }) }}</span>
          <span class="block h-2 overflow-hidden rounded-full bg-surface-sunken" data-part="track" aria-hidden="true">
            <span class="block h-full origin-left rtl:origin-right scale-x-(--pct) rounded-full bg-amber-400 expressive:transition-transform expressive:duration-slower expressive:ease-smooth" :style="{ '--pct': String(row.pct) }" data-part="fill" />
          </span>
          <span class="text-end tabular-nums text-ink-muted" data-part="row-count">{{ fmt(row.n) }}</span>
        </component>
      </li>
    </ul>
    <component :is="'script'" v-if="json" type="application/ld+json" v-html="json" />
  </div>
</template>
