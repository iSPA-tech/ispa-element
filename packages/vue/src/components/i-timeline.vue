<!--
  What it does: Vertical list of events in order, each with a coloured dot on a line.
  How to use it: props mode, progress; slots default; events none.
  Footprint: fluid.
  Needs: timeline-item.
  Docs: https://element.ispa.tech/components/timeline
-->
<script setup lang="ts">
import { timelineRecipe, watchTimeline } from '@ispa-tech/element-core'
import { provide, ref, toRef, watchEffect } from 'vue'
import { useExpressiveMotion } from '../composables/expressive'
import { TIMELINE_PROGRESS } from '../timeline-context'

defineOptions({ name: 'ITimeline' })
// `role="list"` is written out in the markup: Safari drops the list role of a list without markers.

// `mode="left"` is the only layout, so the prop is accepted and nothing reads it.
const props = defineProps({
  mode: { type: String, default: 'left' },
  /** The line fills and the items light up as the page is read. Under the expressive motion switch only; otherwise every item is lit and the line is full. */
  progress: { type: Boolean, default: false },
})

const root = ref<HTMLElement | null>(null)
provide(TIMELINE_PROGRESS, toRef(props, 'progress'))

// The scroll drives the states only while the switch is on (and not under reduced motion); the markup is lit and full without it.
const live = useExpressiveMotion(() => root.value)
watchEffect(
  (onCleanup) => {
    if (props.progress && live.value && root.value) onCleanup(watchTimeline(root.value))
  },
  { flush: 'post' },
)
</script>

<template>
  <ol ref="root" role="list" class="i-timeline" :class="timelineRecipe.root">
    <slot />
  </ol>
</template>
