<!--
  What it does: Thin line between groups of menu items.
  How to use it: props none; slots none; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/menu-divider
-->
<script setup lang="ts">
defineOptions({ name: 'IMenuDivider' })
</script>

<template>
  <li role="separator" class="my-1 h-px list-none bg-border" />
</template>
