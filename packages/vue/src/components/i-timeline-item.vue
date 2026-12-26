<!--
  What it does: One event of a timeline, with its dot in a state or palette colour and its content beside the dot.
  How to use it: props color, label, icon; slots default; events none.
  Footprint: fluid, min-width the dot and 24px of space for the line.
  Needs: icon.
  Docs: https://element.ispa.tech/components/timeline-item
-->
<script setup lang="ts">
import { cssColor, recipeClasses, timelineItemRecipe } from '@ispa-tech/element-core'
import { computed, inject, ref } from 'vue'
import { TIMELINE_PROGRESS } from '../timeline-context'
import IIcon from './i-icon.vue'

defineOptions({ name: 'ITimelineItem' })

const props = defineProps({
  /** A state name, `blue`, `green`, `red`, `gray`, or a hex or rgb colour. */
  color: { type: String, default: 'blue' },
  /** The state in words, for example `Failed`, read before the content. */
  label: { type: String, default: '' },
  /** An icon name drawn in place of the dot, so the state does not rest on colour alone. */
  icon: { type: String, default: '' },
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
    <span v-if="icon" :class="classes.parts.icon" aria-hidden="true" data-part="icon"><IIcon :icon="icon" /></span>
    <div data-part="content"><span v-if="label" :class="classes.parts.label" data-part="label">{{ label }}: </span><slot /></div>
  </li>
</template>
