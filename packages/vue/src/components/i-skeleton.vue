<!--
  What it does: Grey lines that stand in for text while it loads, replaced by the real content when it is ready.
  How to use it: props lines, avatar, loading, paragraph, title, rows, active, silent; slots default; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/skeleton
-->
<script setup lang="ts">
import { recipeClasses, skeletonRecipe } from '@ispa-tech/element-core'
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
  /** The object form: `{ rows }` lines under a title line. */
  paragraph: { type: Object as PropType<{ rows?: number }>, default: undefined },
  /** With `paragraph`: false leaves the title line out. */
  title: { type: Boolean, default: true },
  /** A number of lines, without a title line. */
  rows: { type: Number, default: undefined },
  /** Accepted for pages from 0.x; the sweep always runs, except under reduced motion. */
  active: { type: Boolean, default: true },
  /** Say nothing to a screen reader: for one of many skeletons whose parent announces the loading once. */
  silent: { type: Boolean, default: false },
})

const config = useIspaConfig()
// A title line is drawn over the paragraph rows, so `{ rows: 4 }` is five lines.
const asked = computed(() => {
  if (typeof props.paragraph?.rows === 'number') return props.paragraph.rows + (props.title ? 1 : 0)
  return props.rows ?? props.lines
})
const count = computed(() => Math.max(1, Math.trunc(asked.value) || 1))

const { root, parts } = recipeClasses(skeletonRecipe)
</script>

<template>
  <div v-if="loading" class="i-skeleton" :class="root" :role="silent ? undefined : 'status'" :aria-busy="silent ? undefined : 'true'" :aria-hidden="silent ? 'true' : undefined" v-bind="$attrs">
    <span v-if="!silent" :class="parts.label" data-part="label">{{ config.t('ispa.skeleton.loading', 'Loading') }}</span>
    <span v-if="avatar" :class="parts.avatar" aria-hidden="true" data-part="avatar" />
    <span :class="parts.blocks" aria-hidden="true" data-part="blocks">
      <span
        v-for="n in count"
        :key="n"
        :class="n === count && count > 1 ? parts['line-end'] : parts.line"
        data-part="line"
      />
    </span>
  </div>
  <slot v-else />
</template>
