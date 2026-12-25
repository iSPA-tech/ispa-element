<!--
  What it does: Surface card that groups related content with a border, a soft shadow and even vertical spacing.
  How to use it: props none; slots default; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/box
-->
<script setup lang="ts">
// `i-box` stays on the root as a hook for callers; the utilities are the admin's former `.i-box` rule, unchanged.
defineOptions({ name: 'IBox' })
</script>

<template>
  <div class="i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0"><slot /></div>
</template>
