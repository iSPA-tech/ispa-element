<!--
  What it does: One event of a timeline, with its dot in a state or palette colour and its content beside the dot.
  How to use it: props color; slots default; events none.
  Footprint: fluid, min-width the dot and 24px of space for the line.
  Needs: none.
  Docs: https://element.ispa.io/components/timeline-item
-->
<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { TIMELINE_PROGRESS } from '../timeline-context'

defineOptions({ name: 'ITimelineItem' })

const props = defineProps({
  /** A state name, `blue`, `green`, `red`, `gray`, or a hex or rgb colour. */
  color: { type: String, default: 'blue' },
})

// Literal class names so the Tailwind scanner finds them.
const DOTS: Record<string, string> = {
  blue: 'bg-blue-500',
  green: 'bg-green-500',
  red: 'bg-red-500',
  gray: 'bg-base-400',
  processing: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-danger',
}
// Inside a timeline with `progress` the dot is grey until its item is lit, then the brand colour, and the line has a fill.
const progress = inject(TIMELINE_PROGRESS, ref(false))
const PROGRESS_DOT = 'bg-base-300 transition-colors duration-base motion-reduce:transition-none group-data-[state=lit]/timeline:bg-primary'
const custom = computed(() => (progress.value ? null : props.color in DOTS ? null : /^(#([0-9a-f]{3}|[0-9a-f]{6})|rgba?\(.+\))$/i.test(props.color.trim()) ? { backgroundColor: props.color.trim() } : null))
const dot = computed(() => (progress.value ? PROGRESS_DOT : custom.value ? '' : (DOTS[props.color] ?? DOTS.blue)))
</script>

<template>
  <li class="i-timeline-item group/timeline relative m-0 list-none pb-5 pl-6 text-sm text-ink last:pb-0" :data-state="progress ? 'lit' : undefined">
    <!-- The line runs from the dot to the next item, and is left out after the last. -->
    <span class="absolute top-4 -bottom-1.5 left-1 w-0.5 bg-border group-last/timeline:hidden" aria-hidden="true" data-part="line">
      <!-- Set from the scroll through --fill; full by default, so a page without the switch or without JS shows the whole line. -->
      <span v-if="progress" class="absolute inset-0 origin-top scale-y-(--fill) bg-primary [--fill:1]" data-part="line-fill" />
    </span>
    <span class="absolute top-1.5 left-0 size-2.5 rounded-full ring-2 ring-surface" :class="dot" :style="custom ?? undefined" aria-hidden="true" data-part="dot" />
    <div data-part="content"><slot /></div>
  </li>
</template>
