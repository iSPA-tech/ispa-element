<!--
  What it does: One option of a select, written as an element instead of an entry of the options list.
  How to use it: props value, label, disabled; slots default; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/select-option
-->
<script setup lang="ts">
import type { PropType } from 'vue'

// Data for the select around it: the select reads this element and draws the row itself, so nothing renders here.
defineOptions({ name: 'ISelectOption' })

defineProps({
  value: { type: [String, Number, Boolean] as PropType<string | number | boolean | null>, default: null },
  /** Text of the option for search and for the chosen value, when the content is not plain text. */
  label: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})
</script>

<template>
  <!-- Rendered only when used outside an i-select: nothing to show. -->
  <template v-if="false"><slot /></template>
</template>
