<!--
  What it does: One customer quote with the person who said it, an optional photo and star rating, and optional Review structured data.
  How to use it: props quote, author, role, avatar, rating, jsonLd, itemReviewed; slots default; events none.
  Footprint: fluid, height the quote plus one line for the person; never changes after load.
  Needs: image, rate.
  Docs: https://element.ispa.tech/components/testimonial
-->
<script setup lang="ts">
import { computed } from 'vue'
import { useIspaConfig } from '../config'
import IImage from './i-image.vue'
import IRate from './i-rate.vue'

defineOptions({ name: 'ITestimonial' })

const props = defineProps({
  /** The quote. The default slot replaces it. */
  quote: { type: String, default: '' },
  /** Who said it. */
  author: { type: String, default: '' },
  /** Their job or company. */
  role: { type: String, default: '' },
  /** A photo URL, drawn as a decorative circle. */
  avatar: { type: String, default: '' },
  /** 0 to 5, half steps allowed; 0 draws no stars. */
  rating: { type: Number, default: 0 },
  /** Write `Review` structured data (needs `itemReviewed` and a rating above 0). */
  jsonLd: { type: Boolean, default: false },
  /** What was reviewed: `{ name, type }`, `type` defaults to `Organization`. */
  itemReviewed: { type: Object as () => { name?: string; type?: string } | null, default: null },
})

const stars = computed(() => Math.min(5, Math.max(0, Number(props.rating) || 0)))
const config = useIspaConfig()
const score = computed(() => new Intl.NumberFormat(config.locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(stars.value))
// `<` is escaped so no quote can close the script element.
const json = computed(() => {
  if (!props.jsonLd || !props.itemReviewed?.name || stars.value <= 0) return ''
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Review',
    reviewBody: props.quote,
    author: { '@type': 'Person', name: props.author },
    reviewRating: { '@type': 'Rating', ratingValue: stars.value, bestRating: 5 },
    itemReviewed: { '@type': props.itemReviewed.type || 'Organization', name: props.itemReviewed.name },
  }).replace(/</g, '\\u003c')
})
</script>

<template>
  <figure class="i-testimonial m-0 flex h-full flex-col gap-4 rounded-xl bg-surface p-6 text-ink inset-ring inset-ring-border">
    <!-- The number is printed because a star's shape alone reads poorly; the stars already carry the accessible name. -->
    <div v-if="stars > 0" class="flex items-center gap-2" data-part="rating">
      <IRate :model-value="stars" :allow-half="true" disabled />
      <span class="text-sm font-semibold tabular-nums" aria-hidden="true" data-part="score">{{ score }}</span>
    </div>
    <blockquote class="m-0 text-base/7">
      <p class="m-0"><slot>{{ quote }}</slot></p>
    </blockquote>
    <figcaption class="mt-auto flex items-center gap-3">
      <!-- The wrapper holds the size: the image root is w-full. -->
      <span v-if="avatar" class="size-10 shrink-0 overflow-hidden rounded-full" data-part="avatar">
        <IImage :src="avatar" alt="" ratio="1/1" :width="40" :height="40" />
      </span>
      <div class="min-w-0">
        <div class="truncate text-sm font-semibold" data-part="author">{{ author }}</div>
        <div v-if="role" class="truncate text-sm text-ink-muted" data-part="role">{{ role }}</div>
      </div>
    </figcaption>
    <component :is="'script'" v-if="json" type="application/ld+json" v-html="json" />
  </figure>
</template>
