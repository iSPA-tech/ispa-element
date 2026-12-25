<!--
  What it does: One event of a timeline, with its dot in a state or palette colour and its content beside the dot.
  How to use it: props color; slots default; events none.
  Footprint: fluid, min-width the dot and 24px of space for the line.
  Needs: none.
  Docs: https://element.ispa.tech/components/timeline-item
-->
<script setup lang="ts">
import { cssColor, recipeClasses, timelineItemRecipe } from '@ispa-tech/element-core'
import { computed, inject, ref } from 'vue'
import { TIMELINE_PROGRESS } from '../timeline-context'

defineOptions({ name: 'ITimelineItem' })

const props = defineProps({
  /** A state name, `blue`, `green`, `red`, `gray`, or a hex or rgb colour. */
  color: { type: String, default: 'blue' },
})

// Inside a timeline with `progress` the dots follow the progress and the line has a fill, so the colour is not used.
const progress = inject(TIMELINE_PROGRESS, ref(false))
const custom = computed(() => {
  const color = progress.value ? undefined : cssColor(props.color)
  return color ? { backgroundColor: color } : undefined
})
// The value comes from data; an unknown name draws the default (see `recipeValue`).
const classes = computed(() => recipeClasses(timelineItemRecipe, { color: progress.value || custom.value ? false : props.color, progress: progress.value }))
</script>

<template>
  <li class="i-timeline-item" :class="classes.root" :data-state="progress ? 'lit' : undefined">
    <span :class="classes.parts.line" aria-hidden="true" data-part="line">
      <span v-if="progress" :class="classes.parts['line-fill']" data-part="line-fill" />
    </span>
    <span :class="classes.parts.dot" :style="custom" aria-hidden="true" data-part="dot" />
    <div data-part="content"><slot /></div>
  </li>
</template>
