<!--
  What it does: One event of a timeline, with its dot in a state or palette colour and its content beside the dot.
  How to use it: props color; slots default; events none.
  Footprint: fluid, min-width the dot and 24px of space for the line.
  Needs: none.
  Docs: https://element.ispa.io/components/timeline-item
-->
<script setup lang="ts">
import { computed } from 'vue'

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
const custom = computed(() => (props.color in DOTS ? null : /^(#([0-9a-f]{3}|[0-9a-f]{6})|rgba?\(.+\))$/i.test(props.color.trim()) ? { backgroundColor: props.color.trim() } : null))
const dot = computed(() => (custom.value ? '' : (DOTS[props.color] ?? DOTS.blue)))
</script>

<template>
  <li class="i-timeline-item group/timeline relative m-0 list-none pb-5 pl-6 text-sm text-ink last:pb-0">
    <!-- The line runs from the dot to the next item, and is left out after the last. -->
    <span class="absolute top-4 -bottom-1.5 left-1 w-0.5 bg-border group-last/timeline:hidden" aria-hidden="true" data-part="line" />
    <span class="absolute top-1.5 left-0 size-2.5 rounded-full ring-2 ring-surface" :class="dot" :style="custom ?? undefined" aria-hidden="true" data-part="dot" />
    <div data-part="content"><slot /></div>
  </li>
</template>
