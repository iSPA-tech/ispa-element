<!--
  What it does: Heading over a group of select options written as elements.
  How to use it: props label; slots default; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/select-opt-group
-->
<script setup lang="ts">
// Data for the select around it: a heading over the options inside. The select draws it; nothing renders here.
defineOptions({ name: 'ISelectOptGroup' })

defineProps({
  /** The heading of the group. */
  label: { type: String, default: '' },
})
</script>

<template>
  <!-- Rendered only when used outside an i-select: nothing to show. -->
  <template v-if="false"><slot /></template>
</template>
