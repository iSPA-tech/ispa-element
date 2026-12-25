<!--
  What it does: One tab of a tabs element, with its label and its content.
  How to use it: props tab, disabled; slots default, tab; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/tab-panel
-->
<script setup lang="ts">
// Data for the tabs around it: the tabs read the key, the label and the content, and draw both themselves, so
// nothing renders here.
defineOptions({ name: 'ITabPanel' })

defineProps({
  /** The label as text; the `tab` slot takes markup. */
  tab: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})
</script>

<template>
  <!-- Rendered only when used outside an i-tabs: nothing to show. -->
  <template v-if="false"><slot /></template>
</template>
