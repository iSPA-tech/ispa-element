<!--
  What it does: One label and value pair of a descriptions list.
  How to use it: props label, span; slots default, label; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/descriptions-item
-->
<script setup lang="ts">
// Data for the list around it: the list reads the label, the span and the content, and draws the pair itself, so
// nothing renders here.
defineOptions({ name: 'IDescriptionsItem' })

defineProps({
  /** The label as text; the `label` slot takes markup. */
  label: { type: String, default: '' },
  /** How many columns the pair takes. */
  span: { type: Number, default: 1 },
})
</script>

<template>
  <!-- Rendered only when used outside an i-descriptions: nothing to show. -->
  <template v-if="false"><slot /></template>
</template>
