<!--
  What it does: Panel that lists what needs the operator, one row per item with a count, a label and a link to where it is handled.
  How to use it: props items, max; slots none; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.io/components/attention-strip
-->
<script setup lang="ts">
/**
 * The "needs attention" panel: one row per thing that needs the operator, with what it is, an optional one-line
 * consequence, and a link to where it is handled. Rows with a count of zero are not shown; the panel hides when
 * nothing is left. Danger rows come first, then by count (stable), capped at `max`.
 */
import { safeHref } from '@ispa-tech/element-core'
import { computed, useId, type PropType } from 'vue'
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
  /** Maximum number of rows shown. */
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

/** Rows that need an operator: danger first, then by count (descending, stable), capped; zero counts are not shown. */
const visibleItems = computed(() =>
  (props.items || [])
    .filter((item) => weight(item) > 0)
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) =>
        Number(toneOf(b.item) === 'danger') - Number(toneOf(a.item) === 'danger') ||
        weight(b.item) - weight(a.item) ||
        a.index - b.index,
    )
    .slice(0, props.max)
    .map(({ item }) => item),
)
</script>

<template>
  <section
    v-if="visibleItems.length"
    class="overflow-hidden rounded-xl border border-border bg-surface"
    :aria-labelledby="titleId"
    data-testid="attention-panel"
  >
    <header class="flex items-center gap-2 border-b border-border px-4 py-2.5 text-sm font-semibold text-ink">
      <span :id="titleId">{{ config.t(KEY + 'title', 'Needs attention') }}</span>
      <span class="rounded-full bg-warning-soft px-2 text-xs font-medium tabular-nums text-warning-ink">
        {{ visibleItems.length }}
      </span>
    </header>
    <div role="list" class="divide-y divide-border">
      <div
        v-for="item in visibleItems"
        :key="item.key"
        role="listitem"
        class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
        :data-tone="toneOf(item)"
      >
        <span
          class="grid h-7 min-w-7 place-items-center rounded-lg px-1.5 text-sm font-semibold tabular-nums"
          :class="toneOf(item) === 'danger' ? 'bg-danger-soft text-danger-ink' : 'bg-warning-soft text-warning-ink'"
          data-testid="attention-count"
        >
          {{ isFlag(item) ? '!' : item.count }}
        </span>
        <div class="min-w-0">
          <div class="text-sm font-medium text-ink">
            {{ item.label || config.t(KEY + item.key, inWords(item.key)) }}
          </div>
          <div v-if="item.description" class="mt-0.5 text-xs leading-5 text-ink-muted">{{ item.description }}</div>
        </div>
        <component
          :is="routerLink ?? 'a'"
          v-bind="linkBindings(item)"
          class="inline-flex h-7 items-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold no-underline"
          :class="item.primary ? 'bg-primary text-on-primary hover:bg-primary-hover' : 'border border-border-strong bg-surface text-ink hover:bg-surface-hover'"
          data-testid="attention-action"
        >
          {{ item.action || config.t(KEY + 'open', 'Handle') }}
        </component>
      </div>
    </div>
  </section>
</template>
