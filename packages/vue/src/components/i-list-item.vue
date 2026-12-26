<!--
  What it does: One record of a list, with its content, and an optional block of actions or extra content at the end.
  How to use it: props none; slots default, actions, extra; events none.
  Footprint: fluid, min-width rows have 12px of space above and below; under 640px the actions sit below the content.
  Needs: none.
  Docs: https://element.ispa.tech/components/list-item
-->
<script setup lang="ts">
defineOptions({ name: 'IListItem' })
</script>

<template>
  <li class="i-list-item flex flex-col items-stretch justify-between gap-2 border-border sm:flex-row sm:items-center sm:gap-4 py-3 text-sm text-ink group-data-[layout=vertical]/list:flex-col group-data-[layout=vertical]/list:items-stretch group-data-[split=true]/list:border-b group-data-[split=true]/list:last:border-b-0">
    <div class="flex min-w-0 items-start justify-between gap-4 sm:flex-1" data-part="row">
      <div class="min-w-0 flex-1" data-part="content"><slot /></div>
      <div v-if="$slots.extra" class="shrink-0" data-part="extra"><slot name="extra" /></div>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap gap-4 text-ink-muted sm:shrink-0 group-data-[layout=vertical]/list:mt-1" data-part="actions"><slot name="actions" /></div>
  </li>
</template>
