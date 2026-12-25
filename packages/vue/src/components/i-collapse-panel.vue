<!--
  What it does: One section of a collapse, with a header and content.
  How to use it: props header, forceRender; slots default, header, extra; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/collapse-panel
-->
<script setup lang="ts">
// Data for the collapse around it: the collapse reads the key, the header and the content, and draws the section
// itself, so nothing renders here.
defineOptions({ name: 'ICollapsePanel' })

defineProps({
  /** The title as text; the `header` slot takes markup. */
  header: { type: String, default: '' },
  /** Build the content before the panel is first opened (hidden), so form items inside are registered. */
  forceRender: { type: Boolean, default: false },
})
</script>

<template>
  <!-- Rendered only when used outside an i-collapse: nothing to show. -->
  <template v-if="false"><slot /></template>
</template>
