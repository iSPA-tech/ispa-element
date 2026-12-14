<!--
  What it does: Grey lines that stand in for text while it loads, replaced by the real content when it is ready.
  How to use it: props lines, avatar, loading, paragraph, title, rows, active; slots default; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.io/components/skeleton
-->
<script setup lang="ts">
import { computed, type PropType } from 'vue'
import { useIspaConfig } from '../config'

// Attributes belong to the skeleton, not to the slot content that replaces it.
defineOptions({ name: 'ISkeleton', inheritAttrs: false })

const props = defineProps({
  /** Number of text lines; the last one is shorter. */
  lines: { type: Number, default: 3 },
  /** Round block before the lines. */
  avatar: { type: Boolean, default: false },
  /** False renders the default slot instead of the skeleton. */
  loading: { type: Boolean, default: true },
  /** The ant-design object: `{ rows }` lines under a title line. */
  paragraph: { type: Object as PropType<{ rows?: number }>, default: undefined },
  /** With `paragraph`: false leaves the title line out. */
  title: { type: Boolean, default: true },
  /** A number of lines, without a title line. */
  rows: { type: Number, default: undefined },
  /** Accepted for ant-design pages; the sweep always runs, except under reduced motion. */
  active: { type: Boolean, default: true },
})

const config = useIspaConfig()
// ant-design draws a title line over the paragraph rows, so `{ rows: 4 }` is five lines.
const asked = computed(() => {
  if (typeof props.paragraph?.rows === 'number') return props.paragraph.rows + (props.title ? 1 : 0)
  return props.rows ?? props.lines
})
const count = computed(() => Math.max(1, Math.trunc(asked.value) || 1))

// The base colour is the border token: it shows on the page and on a surface in both themes (the sunken surface
// equals the page background in dark). A lighter band sweeps across it.
// motion-reduce: the endless sweep never settles under the tokens clamp, so it is switched off, and the gradient
// is removed with it, which leaves a plain block and not a band frozen halfway.
const SHIMMER =
  'bg-border bg-linear-to-r from-transparent via-surface-sunken to-transparent bg-size-[200%_100%] bg-no-repeat animate-shimmer motion-reduce:animate-none motion-reduce:bg-none'
</script>

<template>
  <div v-if="loading" class="i-skeleton flex items-start gap-3" role="status" aria-busy="true" v-bind="$attrs">
    <span class="sr-only" data-part="label">{{ config.t('ispa.skeleton.loading', 'Loading') }}</span>
    <span v-if="avatar" class="size-10 shrink-0 rounded-full" :class="SHIMMER" aria-hidden="true" data-part="avatar" />
    <span class="block min-w-0 flex-1 space-y-2.5 py-1" aria-hidden="true" data-part="blocks">
      <span
        v-for="n in count"
        :key="n"
        class="block h-3 rounded-sm"
        :class="[SHIMMER, n === count && count > 1 ? 'w-3/5' : 'w-full']"
        data-part="line"
      />
    </span>
  </div>
  <slot v-else />
</template>
