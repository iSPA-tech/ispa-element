<!--
  What it does: Vertical list of events in order, each with a coloured dot on a line.
  How to use it: props mode; slots default; events none.
  Footprint: fluid.
  Needs: timeline-item.
  Docs: https://element.ispa.io/components/timeline
-->
<script setup lang="ts">
defineOptions({ name: 'ITimeline' })

// `mode="left"` is the only layout, so the prop is accepted and nothing reads it.
defineProps({ mode: { type: String, default: 'left' } })
</script>

<template>
  <ol class="i-timeline m-0 list-none p-0">
    <slot />
  </ol>
</template>
