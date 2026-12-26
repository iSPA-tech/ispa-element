<!--
  What it does: Panel that lists what needs the operator, one row per item with a count, a label and a link to where it is handled.
  How to use it: props items, max; slots none; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/attention-strip
-->
<script setup lang="ts">
/**
 * The "needs attention" panel: one row per thing that needs the operator, with what it is, an optional one-line
 * consequence, and a link to where it is handled. Rows with a count of zero are not shown; the panel hides when
 * nothing is left. Danger rows come first, then by count (stable). `max` rows show; a button shows the rest.
 */
import { attentionStripRecipe, recipeClasses, safeHref } from '@ispa-tech/element-core'
import { computed, ref, useId, type PropType } from 'vue'
import { useRouterLink } from '../composables/router-link'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IAttentionStrip' })

type RouteObject = { query?: Record<string, unknown>; [key: string]: unknown }
type AttentionItem = {
  /** Stable id; also the translation key suffix for the label. */
  key: string
  /** Route name, or a route location object (its query merges with `query`). */
  route: string | RouteObject
  query?: Record<string, unknown>
  /** `true` marks a yes/no condition, shown as "!". */
  count: number | boolean
  label?: string
  description?: string
  action?: string
  tone?: string
  primary?: boolean
}

const props = defineProps({
  /** Rows that may need attention. */
  items: { type: Array as PropType<AttentionItem[]>, default: () => [] },
  /** Rows shown before the "Show N more" button. */
  max: { type: Number, default: 6 },
})

const config = useIspaConfig()
const routerLink = useRouterLink()
const titleId = useId()

const KEY = 'text.dashboard.attention.'
// `posts_pending` reads as "Posts pending" when the application has no translation for the row.
const inWords = (key: string) => {
  const words = key.replace(/[_.-]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Router target for a row: `route` is a route name; a route object is also accepted (its query merges with `query`). */
const linkFor = (item: AttentionItem) =>
  typeof item.route === 'object' && item.route !== null
    ? { ...item.route, query: { ...(item.route.query || {}), ...(item.query || {}) } }
    : { name: item.route, query: item.query || {} }

/** Link attributes: the router target with a router; otherwise an href, which only a string route can give. */
const linkBindings = (item: AttentionItem) =>
  routerLink ? { to: linkFor(item) } : { href: safeHref(item.route) }

/** True for a yes/no condition rather than a count. */
const isFlag = (item: AttentionItem) => item.count === true
/** Numeric weight of a row (flags count as one). */
const weight = (item: AttentionItem) => (isFlag(item) ? 1 : Number(item.count) || 0)
/** Row tone: explicit `danger`, otherwise warning. */
const toneOf = (item: AttentionItem) => (item.tone === 'danger' ? 'danger' : 'warning')

const classes = recipeClasses(attentionStripRecipe).parts
const rootClass = recipeClasses(attentionStripRecipe, { tone: false, look: false }).root
/** The parts of one row, by its tone and the look of its action. */
const rowClasses = (item: AttentionItem) => recipeClasses(attentionStripRecipe, { tone: toneOf(item), look: item.primary ? 'primary' : 'secondary' }).parts

/** Rows that need an operator: danger first, then by count (descending, stable), capped; zero counts are not shown. */
const sortedItems = computed(() =>
  (props.items || [])
    .filter((item) => weight(item) > 0)
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) =>
        Number(toneOf(b.item) === 'danger') - Number(toneOf(a.item) === 'danger') ||
        weight(b.item) - weight(a.item) ||
        a.index - b.index,
    )
    .map(({ item }) => item),
)
const expanded = ref(false)
const visibleItems = computed(() => (expanded.value ? sortedItems.value : sortedItems.value.slice(0, props.max)))
const hiddenCount = computed(() => sortedItems.value.length - visibleItems.value.length)
const labelOf = (item: AttentionItem) => item.label || config.t(KEY + item.key, inWords(item.key))
const actionOf = (item: AttentionItem) => item.action || config.t(KEY + 'open', 'Handle')
</script>

<template>
  <section
    v-if="sortedItems.length"
    :class="rootClass"
    :aria-labelledby="titleId"
    data-testid="attention-panel"
  >
    <header :class="classes.header">
      <span :id="titleId" :class="classes.title || undefined">{{ config.t(KEY + 'title', 'Needs attention') }}</span>
      <span :class="classes.total">
        {{ sortedItems.length }}
      </span>
    </header>
    <div role="list" :class="classes.list">
      <div
        v-for="item in visibleItems"
        :key="item.key"
        role="listitem"
        :class="classes.row"
        :data-tone="toneOf(item)"
      >
        <span
          :class="rowClasses(item).count"
          data-testid="attention-count"
        >
          {{ isFlag(item) ? '!' : item.count }}
        </span>
        <div :class="classes.body">
          <div :class="classes.label">
            {{ labelOf(item) }}
          </div>
          <div v-if="item.description" :class="classes.description">{{ item.description }}</div>
        </div>
        <component
          :is="routerLink ?? 'a'"
          v-bind="linkBindings(item)"
          :class="rowClasses(item).action"
          :aria-label="`${actionOf(item)}: ${labelOf(item)}`"
          data-testid="attention-action"
        >
          {{ actionOf(item) }}
        </component>
      </div>
    </div>
    <button v-if="hiddenCount > 0" type="button" :class="classes.more" data-testid="attention-more" @click="expanded = true">
      {{ config.t(KEY + 'more', 'Show {count} more').replace('{count}', String(hiddenCount)) }}
    </button>
  </section>
</template>
